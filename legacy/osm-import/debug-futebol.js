import dotenv from 'dotenv';
dotenv.config({ path: '../.env' });

const CITY_BOUNDS = {
  'Vitória': { lat: -20.3155, lng: -40.3128 },
};

const OSM_SPORT_MAPPING = {
  futebol: [
    'sport=soccer',
    'sport=futsal',
    'leisure=pitch',
    'leisure=stadium',
    'leisure=sports_centre'
  ],
};

const tags = OSM_SPORT_MAPPING.futebol;
const lat = CITY_BOUNDS['Vitória'].lat;
const lng = CITY_BOUNDS['Vitória'].lng;
const radius = 15000;

const buildQueries = (type) => tags.map(tag => {
  const [key, value] = tag.split('=');
  return `${type}["${key}"="${value}"](around:${radius},${lat},${lng})`;
}).join('\n  ');

const query = `[out:json][timeout:60];
(
  ${buildQueries('node')};
  ${buildQueries('way')};
  ${buildQueries('relation')};
);
out center tags;`;

console.log('Query gerada:');
console.log(query);
console.log('\nLength:', query.length);
console.log('Encoded length:', encodeURIComponent(query).length);