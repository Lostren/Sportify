import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';
import https from 'https';

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

// Mapping baseado nos dados reais do ES
const OSM_SPORT_MAPPING = {
  futebol: ['sport=soccer', 'sport=futsal', 'leisure=pitch'],
  musculacao: ['leisure=fitness_centre', 'leisure=fitness_station'],
  natacao: ['leisure=swimming_pool'],
  skate: ['leisure=skatepark'],
  danca: ['leisure=dance'],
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
          console.log(`   → Erro: ${data.slice(0, 100)}`);
          reject(new Error(`HTTP ${res.statusCode}`));
          return;
        }
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          reject(e);
        }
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
  if (tags.length === 0) return null;
  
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

async function test() {
  // Testar com tag que existe no ES: leisure=fitness_centre (musculação)
  const query = `[out:json][timeout:25];
node["leisure"="fitness_centre"](around:10000,-20.3155,-40.3128);
out center 30;`;
  
  console.log('🧪 TESTE: Vitória + musculação (fitness_centre)');
  
  try {
    const data = await fetchOverpass(query);
    console.log(`✓ Sucesso! ${data.elements?.length || 0} elementos`);
    
    if (data.elements?.length > 0) {
      console.log('\nPrimeiros 5:');
      data.elements.slice(0, 5).forEach(el => {
        console.log(`  - ${el.tags?.name || 'sem nome'} | ${el.tags?.leisure}`);
      });
      
      console.log(`\n📊 Total: ${data.elements.length} locais de musculação em Vitória`);
    }
  } catch (e) {
    console.log('❌ Erro:', e.message);
  }
}

test();