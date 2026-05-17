import dotenv from 'dotenv';
dotenv.config({ path: '../.env' });
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

// Verificar quantos têm address
const { data: all } = await supabase
  .from('sports_locations')
  .select('name, address, city_id')
  .limit(10);

console.log('Sample data:', JSON.stringify(all, null, 2));

// Contar quantos têm address
const { count } = await supabase
  .from('sports_locations')
  .select('*', { count: 'exact', head: true })
  .not('address', 'is', null);

console.log('\nLocais com address:', count);