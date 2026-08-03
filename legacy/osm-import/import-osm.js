import dotenv from 'dotenv';
dotenv.config({ path: '../.env' });
import { createClient } from '@supabase/supabase-js';
import https from 'https';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ Erro: Variáveis de ambiente não encontradas.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const CITY_BOUNDS = {
  'Vitória': { lat: -20.3155, lng: -40.3128 },
  'Vila Velha': { lat: -20.3297, lng: -40.2926 },
  'Cariacica': { lat: -20.2594, lng: -40.4166 },
  'Serra': { lat: -20.1633, lng: -40.2990 }
};

// Mapping baseado nos dados reais do ES via Overpass
  const OSM_SPORT_MAPPING = {
    // Campos que têm dados no ES:
    futebol: [
      'sport=soccer',
      'sport=futsal',
      'leisure=pitch',
      'leisure=stadium',
      'leisure=sports_centre'
    ],
  musculacao: ['leisure=fitness_centre', 'leisure=fitness_station', 'sport=fitness'],
  crossfit: ['leisure=fitness_centre', 'sport=crossfit', 'sport=exercise'],
  skate: ['leisure=skatepark', 'sport=skateboard'],
  tenis: ['sport=tennis'],
  escalada: ['sport=climbing'],
  natacao: ['leisure=swimming_pool'],
  danca: ['leisure=dance'],
  basquete: ['sport=basketball'],
  volei: ['sport=volleyball'],
  corrida: ['leisure=track', 'sport=athletics'],
  
  // Campos que não têm dados no ES (vão retornar 0):
  judo: ['sport=judo'],
  jiu_jitsu: ['sport=judo'],
  yoga: ['leisure=yoga'],
  surf: ['sport=surfing', 'leisure=slipway'],
  kitesurf: ['sport=kitesurfing'],
  stand_up_paddle: ['leisure=marina'],
  skimboard: ['leisure=slipway'],
  ciclismo: ['sport=cycling'],
  beach_tennis: ['sport=beach_tennis'],
  handball: ['sport=handball'],
  ping_pong: ['sport=table_tennis']
};

function fetchOverpass(query, retries = 3) {
  return new Promise((resolve, reject) => {
    const url = 'https://overpass-api.de/api/interpreter';
    const postData = `data=${encodeURIComponent(query)}`;

    console.log('   DEBUG: query length =', query.length, 'postData length =', Buffer.byteLength(postData));

    const options = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
        'User-Agent': 'SportifyMVP/1.0 contato@sportify.com',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = https.request(url, options, (res) => {
      console.log(`   → Overpass: ${res.statusCode}`);
      
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode}: ${data.slice(0, 100)}`));
          return;
        }
        
        try {
          const json = JSON.parse(data);
          if (json.remark) {
            reject(new Error(json.remark));
            return;
          }
          resolve(json);
        } catch (e) {
          reject(new Error(`Parse error: ${e.message}`));
        }
      });
    });

    req.on('error', async (err) => {
      if (retries > 0) {
        console.log(`   ⏳ Erro, tentando novamente... (${retries} restantes)`);
        await new Promise(r => setTimeout(r, 2000));
        resolve(fetchOverpass(query, retries - 1));
      } else {
        reject(err);
      }
    });

    req.setTimeout(60000, () => {
      req.destroy();
      reject(new Error('Timeout (60s) na API Overpass'));
    });

    req.write(postData);
    req.end();
  });
}

function parseOverpassResults(data, sportName) {
  const elements = data.elements || [];
  const locations = [];
  const seen = new Set(); // Deduplicação em memória

  for (const el of elements) {
    let lat, lng, name;

    if (el.type === 'node') {
      lat = el.lat;
      lng = el.lon;
    } else if (el.type === 'way' && el.center) {
      lat = el.center.lat;
      lng = el.center.lon;
    } else if (el.type === 'relation' && el.center) {
      lat = el.center.lat;
      lng = el.center.lon;
    } else {
      continue;
    }

    // Ignorar elementos sem name real (não usar fallback)
    const rawName = el.tags?.name || el.tags?.official_name;
    if (!rawName) continue;
    name = rawName;

    // Deduplicar por name+lat+lng
    const key = `${name.trim().toLowerCase()}-${lat.toFixed(5)}-${lng.toFixed(5)}`;
    if (seen.has(key)) continue;
    seen.add(key);

    // Para leisure=pitch sem sport específico, filtrar (quadra genérica)
    // Apenas para esportes que não usam leisure=pitch no mapping
    const leisure = el.tags?.leisure;
    const sport = el.tags?.sport;
    const usesLeisurePitch = ['futebol'].includes(sportName.toLowerCase());
    if (leisure === 'pitch' && !sport && !usesLeisurePitch) {
      continue;
    }

    if (lat && lng) {
      locations.push({
        name,
        latitude: lat,
        longitude: lng,
        address: el.tags?.['addr:street'] 
          ? `${el.tags['addr:street']}${el.tags['addr:housenumber'] ? ' ' + el.tags['addr:housenumber'] : ''}`
          : null,
        phone: el.tags?.phone || null,
        website: el.tags?.website || null,
        opening_hours: el.tags?.opening_hours || null,
        source_external_id: String(el.id)
      });
    }
  }

  return locations;
}

function buildOverpassQuery(sportName, lat, lng, radius = 15000) {
  const tags = OSM_SPORT_MAPPING[sportName.toLowerCase()] || [];

  if (tags.length === 0) return null;

  // Para cada tag, criar queries para node, way e relation
  const buildQueries = (type) => tags.map(tag => {
    const [key, value] = tag.split('=');
    return `${type}["${key}"="${value}"](around:${radius},${lat},${lng})`;
  }).join('\n  ');

  const nodeQueries = buildQueries('node');
  const wayQueries = buildQueries('way');
  const relationQueries = buildQueries('relation');

  return `[out:json][timeout:60];
(
  ${nodeQueries};
  ${wayQueries};
  ${relationQueries};
);
out center tags;`;
}

async function loadCities() {
  const { data, error } = await supabase
    .from('cities')
    .select('id, name, latitude, longitude');

  if (error) throw new Error(`Erro ao buscar cidades: ${error.message}`);
  return data;
}

async function loadSports() {
  const { data, error } = await supabase
    .from('sports_taxonomy')
    .select('id, name');

  if (error) throw new Error(`Erro ao buscar esportes: ${error.message}`);
  return data;
}

async function insertLocations(locations, sportId, cityId) {
  if (locations.length === 0) return 0;

  const records = locations.map(loc => ({
    name: loc.name,
    sport_id: sportId,
    city_id: cityId,
    latitude: loc.latitude,
    longitude: loc.longitude,
    location: `POINT(${loc.longitude} ${loc.latitude})`,
    address: loc.address,
    phone: loc.phone,
    website: loc.website,
    opening_hours: loc.opening_hours,
    source: 'osm',
    source_external_id: loc.source_external_id
  }));

  // Upsert para evitar duplicatas
  const { error } = await supabase
    .from('sports_locations')
    .upsert(records, {
      onConflict: 'source,source_external_id,sport_id,city_id',
      ignoreDuplicates: false
    });

  if (error) {
    console.error(`   ❌ Erro ao inserir: ${error.message}`);
    return 0;
  }

  return records.length;
}

async function updateCoverage(cityId, sportId, status = 'imported') {
  const { error } = await supabase
    .from('sports_city_coverage')
    .update({ 
      status,
      last_imported_at: new Date().toISOString()
    })
    .eq('city_id', cityId)
    .eq('sport_id', sportId);

  if (error) {
    console.error(`   ❌ Erro ao atualizar coverage: ${error.message}`);
  }
}

async function importCitySport(city, sport, index, total) {
  const bounds = CITY_BOUNDS[city.name];
  
  if (!bounds) {
    console.log(`   ⚠️ Sem coordenadas para ${city.name}`);
    return { imported: 0, error: true };
  }

  const query = buildOverpassQuery(sport.name, bounds.lat, bounds.lng);
  
  if (!query) {
    return { imported: 0, error: false };
  }

  try {
    const data = await fetchOverpass(query);
    const locations = parseOverpassResults(data, sport.name);
    
    if (locations.length > 0) {
      const inserted = await insertLocations(locations, sport.id, city.id);
      await updateCoverage(city.id, sport.id, 'imported');
      return { imported: inserted, error: false };
    }
    
    return { imported: 0, error: false };
  } catch (err) {
    console.error(`   ❌ Erro: ${err.message}`);
    return { imported: 0, error: true };
  }
}

async function main() {
  console.log('\n🚀 IMPORTADOR OSM → SUPABASE');
  console.log('='.repeat(50));

  console.log('\n📍 Carregando dados do banco...');
  
  const cities = await loadCities();
  const sports = await loadSports();

  console.log(`   ✓ Cidades carregadas: ${cities.length}`);
  console.log(`   ✓ Esportes carregados: ${sports.length}`);

  const total = cities.length * sports.length;
  let current = 0;
  let totalImported = 0;
  let withErrors = 0;

  console.log(`\n📦 Iniciando importação de ${total} combinações...`);
  console.log('='.repeat(50));

  const SPORTS_FILTER = ['futebol']; // 🏆 Apenas futebol (deixe vazio para importar todos)

  for (const city of cities) {
    for (const sport of sports) {
      if (SPORTS_FILTER.length > 0 && !SPORTS_FILTER.includes(sport.name)) {
        continue; // Pular esportes não filtrados
      }
      current++;
      const percent = Math.round((current / total) * 100);
      
      process.stdout.write(`   [${current}/${total}] ${city.name} + ${sport.name}... `);

      const result = await importCitySport(city, sport, current, total);

      if (result.imported > 0) {
        console.log(`✓ ${result.imported} locais`);
        totalImported += result.imported;
      } else if (result.error) {
        console.log('❌ erro');
        withErrors++;
      } else {
        console.log('sem dados');
      }

      // Throttling: esperar 1.5s entre cada chamada para não sobrecarregar a API
      await new Promise(r => setTimeout(r, 1500));
    }
  }

  console.log('\n' + '='.repeat(50));
  console.log('📊 RESUMO DA IMPORTAÇÃO');
  console.log('='.repeat(50));
  console.log(`   Total de locais inseridos: ${totalImported}`);
  console.log(`   Combinações processadas: ${current}`);
  console.log(`   Combinações com erro: ${withErrors}`);
  console.log('='.repeat(50));
  console.log('\n✅ Importação concluída!');
}

main().catch(err => {
  console.error('\n❌ Erro fatal:', err.message);
  process.exit(1);
});