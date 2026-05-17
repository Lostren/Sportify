import 'dotenv/config';
import https from 'https';

const testEndpoints = [
  'https://overpass-api.de/api/status',
  'https://overpass.kumi.systems/api/status'
];

for (const endpoint of testEndpoints) {
  console.log(`\n🔍 Testando: ${endpoint}`);
  
  try {
    const result = await new Promise((resolve, reject) => {
      const req = https.get(endpoint, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ status: res.statusCode, data: data.slice(0, 500) }));
      });
      req.on('error', reject);
      req.setTimeout(10000, () => reject(new Error('Timeout')));
    });
    
    console.log(`   Status: ${result.status}`);
    console.log(`   Response: ${result.data.substring(0, 200)}...`);
  } catch (err) {
    console.log(`   ❌ Erro: ${err.message}`);
  }
}

console.log('\n---');
console.log('Agora testando uma query simples:');

const simpleQuery = `[out:json][timeout:10];
node(50.6,7.0,50.7,7.1);
out;`;

const encoded = encodeURIComponent(simpleQuery);

try {
  const result = await new Promise((resolve, reject) => {
    const url = `https://overpass-api.de/api/interpreter?data=${encoded}`;
    const req = https.get(url, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, data: data.slice(0, 1000) }));
    });
    req.on('error', reject);
    req.setTimeout(30000, () => reject(new Error('Timeout')));
  });
  
  console.log(`Status: ${result.status}`);
  console.log(`Response: ${result.data.substring(0, 500)}`);
} catch (err) {
  console.log(`Erro: ${err.message}`);
}