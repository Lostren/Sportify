import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import https from 'https';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ Erro: Variáveis de ambiente não encontradas.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

function fetchOverpass(query) {
  return new Promise((resolve, reject) => {
    const url = 'https://overpass-api.de/api/interpreter';
    const postData = `data=${encodeURIComponent(query)}`;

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
      console.log('   → Overpass status:', res.statusCode, '| Content-Type:', res.headers['content-type']);
      
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        // Verificar status antes de parsear
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode}: ${data.slice(0, 200)}`));
          return;
        }
        
        try {
          const json = JSON.parse(data);
          resolve(json);
        } catch (e) {
          reject(new Error(`Retornou HTML em vez de JSON: ${data.slice(0, 100)}`));
        }
      });
    });

    req.on('error', reject);
    req.setTimeout(30000, () => {
      req.destroy();
      reject(new Error('Timeout na API Overpass (30s)'));
    });

    req.write(postData);
    req.end();
  });
}

// Query exploratória: menor para testar (5km, timeout 25s, max 50 resultados)
function buildExploratoryQuery(lat, lng, radius = 5000) {
  return `[out:json][timeout:25];
(
  node["sport"](around:${radius},${lat},${lng});
  way["sport"](around:${radius},${lat},${lng});
  node["leisure"](around:${radius},${lat},${lng});
  way["leisure"](around:${radius},${lat},${lng});
);
out tags center 50;`;
}

async function exploreCity(cityName, lat, lng) {
  console.log(`\n🔍 Explorando ${cityName} (${lat}, ${lng})...`);
  
  const query = buildExploratoryQuery(lat, lng);
  
  try {
    const data = await fetchOverpass(query);
    const elements = data.elements || [];
    
    console.log(`   ✓ ${elements.length} elementos encontrados`);
    
    // Extrair todas as tags de sport e leisure
    const sports = new Set();
    const leisures = new Set();
    const amenities = new Set();
    
    for (const el of elements) {
      const tags = el.tags || {};
      
      if (tags.sport) {
        tags.sport.split(';').forEach(s => sports.add(s.trim()));
      }
      if (tags.leisure) {
        tags.leisure.split(';').forEach(l => leisures.add(l.trim()));
      }
      if (tags.amenity) {
        tags.amenity.split(';').forEach(a => amenities.add(a.trim()));
      }
    }
    
    return {
      city: cityName,
      sports: Array.from(sports).sort(),
      leisures: Array.from(leisures).sort(),
      amenities: Array.from(amenities).sort(),
      total: elements.length
    };
    
  } catch (error) {
    console.error(`   ❌ Erro: ${error.message}`);
    return {
      city: cityName,
      sports: [],
      leisures: [],
      amenities: [],
      total: 0,
      error: error.message
    };
  }
}

async function main() {
  console.log('🚀 EXPLORATÓRIO DE TAGS - Descobrir dados reais do ES');
  console.log('='.repeat(60));
  
  // Carregar cidades do Supabase
  const { data: cities, error } = await supabase
    .from('cities')
    .select('id, name, latitude, longitude');
  
  if (error) {
    console.error('❌ Erro ao buscar cidades:', error.message);
    process.exit(1);
  }
  
  console.log(`📍 ${cities.length} cidades encontradas no banco`);
  
  // Explorar cada cidade
  const results = [];
  
  for (const city of cities) {
    const result = await exploreCity(city.name, city.latitude, city.longitude);
    results.push(result);
    
    // Pequena pausa entre запросs para não sobrecarregar
    await new Promise(r => setTimeout(r, 1000));
  }
  
  // Consolidar resultados
  console.log('\n' + '='.repeat(60));
  console.log('📊 RESULTADOS CONSOLIDADOS');
  console.log('='.repeat(60));
  
  const allSports = new Set();
  const allLeisures = new Set();
  const allAmenities = new Set();
  
  for (const r of results) {
    r.sports.forEach(s => allSports.add(s));
    r.leisures.forEach(l => allLeisures.add(l));
    r.amenities.forEach(a => allAmenities.add(a));
  }
  
  console.log('\n🏆 SPORTS encontrados (todas as cidades):');
  console.log('   ' + Array.from(allSports).join(', '));
  
  console.log('\n🎯 LEISURES encontrados (todas as cidades):');
  console.log('   ' + Array.from(allLeisures).join(', '));
  
  console.log('\n🏢 AMENITIES encontrados (todas as cidades):');
  console.log('   ' + Array.from(allAmenities).join(', '));
  
  // Breakdown por cidade
  console.log('\n' + '='.repeat(60));
  console.log('📍 DETALHAMENTO POR CIDADE');
  console.log('='.repeat(60));
  
  for (const r of results) {
    console.log(`\n${r.city}:`);
    console.log(`   Total elementos: ${r.total}`);
    console.log(`   Sports: ${r.sports.length} - ${r.sports.join(', ')}`);
    console.log(`   Leisures: ${r.leisures.length} - ${r.leisures.join(', ')}`);
  }
  
  console.log('\n✅ Exploração concluída!');
  console.log('   Use esses dados para criar o mapping real no import-osm.js');
}

main().catch(err => {
  console.error('\n❌ Erro fatal:', err.message);
  process.exit(1);
});