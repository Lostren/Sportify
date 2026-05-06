const SUPABASE_URL = 'https://incxtmuqqdrsfdpqygoo.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImluY3h0bXVxcWRyc2ZkcHF5Z29vIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc4MTkyNzEsImV4cCI6MjA5MzM5NTI3MX0.nSYKxAOeLOOkAOEEixP8_cgDiYoIVE48T8v_IdixLrI';

if (!window.supabaseApp) {
  window.supabaseApp = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}
