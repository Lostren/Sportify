import dotenv from 'dotenv';
dotenv.config({ path: '../.env' });
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

// Ver os que têm address
const { data } = await supabase
  .from('sports_locations')
  .select('name, address, city_name')
  .not('address', 'is', null)
  .limit(20);

console.log('Locais com address:', JSON.stringify(data, null, 2));