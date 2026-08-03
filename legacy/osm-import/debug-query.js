import https from 'https';

const query = `[out:json][timeout:30];
(
  node["sport"="soccer"](around:15000,-20.3155,-40.3128);
  way["sport"="soccer"](around:15000,-20.3155,-40.3128);
);
out center;
`;

const postData = `data=${encodeURIComponent(query)}`;

const options = {
  hostname: 'overpass-api.de',
  path: '/api/interpreter',
  method: 'POST',
  headers: {
    'Content-Type': 'application/x-www-form-urlencoded',
    'Content-Length': Buffer.byteLength(postData),
    'Accept': 'application/json'
  }
};

console.log('Enviando query...');

const req = https.request(options, (res) => {
  console.log('Status:', res.statusCode);
  console.log('Content-Type:', res.headers['content-type']);

  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('Data length:', data.length);
    console.log('First 800 chars:', data.slice(0, 800));
  });
});

req.on('error', console.error);
req.write(postData);
req.end();