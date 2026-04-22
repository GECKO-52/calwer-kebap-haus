import { createClient } from '@supabase/supabase-js';
const sb = createClient(process.env.VITE_SUPABASE_URL!, process.env.VITE_SUPABASE_ANON_KEY!);

async function run() {
  const { data: before } = await sb.from('orders').select('id, status').eq('id', 19).single();
  console.log('before:', before);
  const { data, error } = await sb.from('orders').update({ status: 'confirmed' }).eq('id', 19).select();
  console.log('update result:', JSON.stringify({ rows: data?.length, error, data }, null, 2));
  const { data: after } = await sb.from('orders').select('id, status').eq('id', 19).single();
  console.log('after:', after);
  // reset to pending so the demo card stays on Neu
  await sb.from('orders').update({ status: 'pending' }).eq('id', 19);
  process.exit(0);
}
run();
