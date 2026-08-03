import https from 'https';

const query = `[out:json][timeout:60];
(
  node["sport"="soccer"](around:15000,-20.3155,-40.3128);
  node["sport"="futsal"](around:15000,-20.3155,-40.3128);
  node["leisure"="pitch"](around:15000,-20.3155,-40.3128);
  node["leisure"="stadium"](around:15000,-20.3155,-40.3128);
  node["leisure"="sports_centre"](around:15000,-20.3155,-40.3128);
);
out center;`;

const postData = `data=${encodeURIComponent(query)}`;

const options = {
  hostname: 'overpass-api.de',
  path: '/api/interpreter',
  method: 'POST',
  headers: {
    'Content-Type': 'application/x-www-form-urlencoded',
    'Content-Length': Buffer.byteLength(postData),
    'User-Agent': 'SportifyMVP/1.0'
  }
};

const req = https.request(options, (res) => {
  console.log('Status:', res.statusCode);
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('Response:', data.slice(0, 500));
  });
});

req.on('error', console.error);
req.write(postData);
req.end();