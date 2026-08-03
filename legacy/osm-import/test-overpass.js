import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import https from 'https';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ Erro: Variáveis de ambiente não encontradas.');
  console.error('   Certifique-se de que .env tem SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

function fetchOverpass(query, retryCount = 0) {
  return new Promise((resolve, reject) => {
    const endpoints = [
      'https://overpass-api.de/api/interpreter',
      'https://overpass.kumi.systems/api/interpreter'
    ];
    
    const tryEndpoint = (endpointIndex) => {
      if (endpointIndex >= endpoints.length) {
        reject(new Error('Todos os endpoints Overpass falharam'));
        return;
      }
      
      const url = endpoints[endpointIndex];
      const postData = `data=${encodeURIComponent(query)}`;
      
      const options = {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Content-Length': Buffer.byteLength(postData),
          'Accept': 'application/json',
          'User-Agent': 'SportifyImport/1.0 (sportify-app@example.com)'
        }
      };
      
      const req = https.request(url, options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            const json = JSON.parse(data);
            if (json.remark || json.error) {
              console.log(`   ⚠️ Endpoint ${endpointIndex + 1} retornou: ${json.remark || json.error}`);
              tryEndpoint(endpointIndex + 1);
              return;
            }
            resolve(json);
          } catch (e) {
            console.log(`   ⚠️ Endpoint ${endpointIndex + 1} retornou HTML (${data.slice(0, 50)}...), tentando próximo...`);
            tryEndpoint(endpointIndex + 1);
          }
        });
      });

      req.on('error', (err) => {
        console.log(`   ⚠️ Erro no endpoint ${endpointIndex + 1}: ${err.message}`);
        tryEndpoint(endpointIndex + 1);
      });

      req.setTimeout(60000, () => {
        req.destroy();
        tryEndpoint(endpointIndex + 1);
      });
      
      req.write(postData);
      req.end();
    };
    
    tryEndpoint(0);
  });
}

function parseOverpassResults(data, sportName) {
  const elements = data.elements || [];
  const locations = [];

  for (const el of elements) {
    let lat, lng, name;

    if (el.type === 'node') {
      lat = el.lat;
      lng = el.lon;
    } else if (el.type === 'way' && el.center) {
      lat = el.center.lat;
      lng = el.center.lon;
    } else {
      continue;
    }

    name = el.tags?.name || el.tags?.official_name || `${sportName} - ${el.id}`;

    if (lat && lng) {
      locations.push({
        name,
        latitude: lat,
        longitude: lng,
        address: el.tags?.['addr:street'] 
          ? `${el.tags['addr:street']}${el.tags['addr:housenumber'] ? ' ' + el.tags['addr:housenumber'] : ''}`
          : null,
        source_external_id: String(el.id)
      });
    }
  }

  return locations;
}

async function loadCityAndSport() {
  console.log('📍 Carregando cidades e esportes do Supabase...');

  const { data: cities, error: cityError } = await supabase
    .from('cities')
    .select('id, name, latitude, longitude')
    .ilike('name', 'Vitória');

  if (cityError || !cities?.length) {
    throw new Error(`Erro ao buscar cidade: ${cityError?.message || 'não encontrada'}`);
  }

  const { data: sports, error: sportError } = await supabase
    .from('sports_taxonomy')
    .select('id, name')
    .ilike('name', 'futebol');

  if (sportError || !sports?.length) {
    throw new Error(`Erro ao buscar esporte: ${sportError?.message || 'não encontrado'}`);
  }

  console.log(`   ✓ Cidade: ${cities[0].name} (${cities[0].latitude}, ${cities[0].longitude})`);
  console.log(`   ✓ Esporte: ${sports[0].name}`);

  return {
    city: cities[0],
    sport: sports[0]
  };
}

// Query simples para testar se API está funcionando
function getSimpleTestQuery(lat, lng) {
  return `[out:json][timeout:25];
node(around:1000,${lat},${lng});
out 10;`;
}

// Query completa com correções: timeout 60, relation, out center tags
function buildOverpassQuery(sportName, lat, lng, radius = 15000) {
  const sportTags = {
    futebol: [
      'sport=soccer',
      'sport=football',
      'leisure=pitch'
    ],
    basquete: ['sport=basketball'],
    volei: ['sport=volleyball'],
    natacao: ['leisure=swimming_pool', 'sport=swimming'],
    musculacao: ['leisure=fitness', 'sport=gym'],
    crossfit: ['leisure=fitness_centre', 'leisure=gym'],
    corrida: ['sport=athletics', 'leisure=track'],
    tenis: ['sport=tennis', 'leisure=pitch'],
    judo: ['sport=judo'],
    jiu_jitsu: ['sport=judo', 'leisure=dojo'],
    yoga: ['leisure=yoga', 'sport=yoga'],
    danca: ['leisure=dance'],
    escalada: ['sport=climbing', 'leisure=climbing'],
    surf: ['sport=surfing'],
    kitesurf: ['sport=kitesurfing'],
    stand_up_paddle: ['leisure=water_slide', 'sport=paddle'],
    skimboard: ['leisure=track'],
    skate: ['leisure=skatepark', 'sport=skateboarding'],
    ciclismo: ['sport=cycling', 'highway=cycleway'],
    beach_tennis: ['sport=beach_tennis']
  };

  const tags = sportTags[sportName.toLowerCase()] || [];

  if (tags.length === 0) {
    console.warn(`   ⚠️ Sem mapping para ${sportName}`);
    return null;
  }

  // Construir queries para node, way e relation
  const buildTagQueries = (type) => tags.map(tag => {
    const [key, value] = tag.split('=');
    return `${type}["${key}"="${value}"](around:${radius},${lat},${lng})`;
  }).join('\n  ');

  const nodeQueries = buildTagQueries('node');
  const wayQueries = buildTagQueries('way');
  const relationQueries = buildTagQueries('relation');

  return `[out:json][timeout:60];
(
  ${nodeQueries};
  ${wayQueries};
  ${relationQueries};
);
out center tags;`;
}

async function runTest() {
  console.log('\n🚀 TESTE OVERPASS - Dry Run');
  console.log('='.repeat(50));

  const { city, sport } = await loadCityAndSport();

  // PASSO 1: Testar API com query simples
  console.log('\n📡 Testando API com query mínima...');
  const simpleQuery = getSimpleTestQuery(city.latitude, city.longitude);
  
  try {
    const simpleData = await fetchOverpass(simpleQuery);
    console.log(`   ✓ API OK! Elementos recebidos: ${simpleData.elements?.length || 0}`);
  } catch (error) {
    console.error('\n❌ API não está respondendo:', error.message);
    console.log('   Problema pode ser na Overpass API ou conexão.');
    process.exit(1);
  }

  // PASSO 2: Query do esporte
  console.log(`\n📡 Fazendo query para ${city.name} + ${sport.name}...`);

  const query = buildOverpassQuery(sport.name, city.latitude, city.longitude);

  if (!query) {
    console.log('❌ Query não definida para este esporte');
    return;
  }

  try {
    const data = await fetchOverpass(query);

    console.log(`   ✓ Resposta recebida: ${data.elements?.length || 0} elementos`);

    const locations = parseOverpassResults(data, sport.name);

    console.log(`   ✓ Locations parsing: ${locations.length} locais encontrados`);
    console.log('\n📋 PRÉ-VISUALIZAÇÃO (primeiros 5):');
    console.log('-'.repeat(50));

    locations.slice(0, 5).forEach((loc, i) => {
      console.log(`  ${i + 1}. ${loc.name}`);
      console.log(`     Lat: ${loc.latitude}, Lng: ${loc.longitude}`);
      if (loc.address) console.log(`     End: ${loc.address}`);
    });

    if (locations.length > 5) {
      console.log(`\n   ... e mais ${locations.length - 5} locais`);
    }

    console.log('\n✅ Teste concluído com sucesso!');
    console.log('   Este foi um DRY-RUN - nenhum dado foi inserido no banco.');

  } catch (error) {
    console.error('\n❌ Erro durante teste:', error.message);
    process.exit(1);
  }
}

runTest();