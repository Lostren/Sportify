import dotenv from 'dotenv';
dotenv.config({ path: '../.env' });
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const { data, error } = await supabase.rpc('get_nearby_locations', {
  p_sport_key: 'musculacao',
  p_lat: -20.3155,
  p_lng: -40.3128,
  p_radius_meters: 5000
});

if (error) console.error(error);
else console.log(JSON.stringify(data.slice(0, 5), null, 2));