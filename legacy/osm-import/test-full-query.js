import https from 'https';

const query = `[out:json][timeout:60];
(
  node["sport"="soccer"](around:15000,-20.3155,-40.3128);
  node["sport"="futsal"](around:15000,-20.3155,-40.3128);
  node["leisure"="pitch"](around:15000,-20.3155,-40.3128);
  node["leisure"="stadium"](around:15000,-20.3155,-40.3128);
  node["leisure"="sports_centre"](around:15000,-20.3155,-40.3128);
  way["sport"="soccer"](around:15000,-20.3155,-40.3128);
  way["sport"="futsal"](around:15000,-20.3155,-40.3128);
  way["leisure"="pitch"](around:15000,-20.3155,-40.3128);
  way["leisure"="stadium"](around:15000,-20.3155,-40.3128);
  way["leisure"="sports_centre"](around:15000,-20.3155,-40.3128);
  relation["sport"="soccer"](around:15000,-20.3155,-40.3128);
  relation["sport"="futsal"](around:15000,-20.3155,-40.3128);
  relation["leisure"="pitch"](around:15000,-20.3155,-40.3128);
  relation["leisure"="stadium"](around:15000,-20.3155,-40.3128);
  relation["leisure"="sports_centre"](around:15000,-20.3155,-40.3128);
);
out center tags;`;

const postData = `data=${encodeURIComponent(query)}`;

const options = {
  hostname: 'overpass-api.de',
  path: '/api/interpreter',
  method: 'POST',
  headers: {
    'Content-Type': 'application/x-www-form-urlencoded',
    'Content-Length': Buffer.byteLength(postData),
    'User-Agent': 'SportifyMVP/1.0 contato@sportify.com',
    'Accept': 'application/json'
  }
};

console.log('Post data length:', Buffer.byteLength(postData));

const req = https.request(options, (res) => {
  console.log('Status:', res.statusCode);
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('Response:', data.slice(0, 800));
  });
});

req.on('error', console.error);
req.setTimeout(60000, () => {
  req.destroy();
  console.log('Timeout!');
});
req.write(postData);
req.end();