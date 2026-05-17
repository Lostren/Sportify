import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import https from 'https';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const OSM_SPORT_MAPPING = {
  musculacao: ['leisure=fitness_centre'],
  natacao: ['leisure=swimming_pool'],
};

function fetchOverpass(query) {
  return new Promise((resolve, reject) => {
    const url = 'https://overpass-api.de/api/interpreter';
    const postData = `data=${encodeURIComponent(query)}`;

    const options = {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
        'User-Agent': 'SportifyMVP/1.0',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = https.request(url, options, (res) => {
      console.log(`   → Status: ${res.statusCode}`);
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode}`));
          return;
        }
        resolve(JSON.parse(data));
      });
    });

    req.on('error', reject);
    req.setTimeout(30000, () => { req.destroy(); reject(new Error('Timeout')); });
    req.write(postData);
    req.end();
  });
}

function buildQuery(sport, lat, lng) {
  const tags = OSM_SPORT_MAPPING[sport] || [];
  const qs = tags.map(t => {
    const [k, v] = t.split('=');
    return `node["${k}"="${v}"](around:15000,${lat},${lng});`;
  }).join('\n  ');

  return `[out:json][timeout:30];
(
  ${qs}
);
out center 100;`;
}

async function testImport() {
  console.log('🧪 TESTE: Importar 2 sports para Vitória\n');

  const cityId = 'bff4e4fa-9af7-4f17-877e-003a345ceee5';
  const lat = -20.3155, lng = -40.3128;

  for (const [sportName, tags] of Object.entries(OSM_SPORT_MAPPING)) {
    console.log(`📦 Processando ${sportName}...`);
    
    const { data: sports } = await supabase
      .from('sports_taxonomy')
      .select('id, name')
      .ilike('name', sportName)
      .limit(1);
    
    if (!sports?.length) {
      console.log(`   ⚠️ Sport ${sportName} não encontrado no banco`);
      continue;
    }
    
    const sportId = sports[0].id;
    console.log(`   ✓ Sport ID: ${sportId}`);

    const query = buildQuery(sportName, lat, lng);
    const data = await fetchOverpass(query);
    const elements = data.elements || [];
    
    console.log(`   → ${elements.length} elementos OSM`);

    if (elements.length > 0) {
      const records = elements.map(el => ({
        name: el.tags?.name || `${sportName} - ${el.id}`,
        sport_id: sportId,
        city_id: cityId,
        latitude: el.lat,
        longitude: el.lon,
        location: `POINT(${el.lon} ${el.lat})`,
        source: 'osm',
        source_external_id: String(el.id)
      }));

      const { error } = await supabase
        .from('sports_locations')
        .upsert(records, {
          onConflict: 'source,source_external_id,sport_id,city_id'
        });

      if (error) {
        console.log(`   ❌ Erro: ${error.message}`);
      } else {
        console.log(`   ✓ ${records.length} locais inseridos/atualizados`);
      }
    }

    await new Promise(r => setTimeout(r, 2000));
  }

  console.log('\n✅ Teste concluído!');
  
  const { count } = await supabase
    .from('sports_locations')
    .select('*', { count: 'exact', head: true });
  
  console.log(`📊 Total em sports_locations: ${count}`);
}

testImport().catch(e => console.error('❌', e.message));