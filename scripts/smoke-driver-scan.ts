/**
 * Simuliert den Driver-Scan-Workflow auf DB-Ebene:
 *  1. preparing → delivering (Auto-Transition beim Scan)
 *  2. delivering → delivered + paymentStatus='paid' (Geliefert-Button)
 */
import { createClient } from '@supabase/supabase-js';
const sb = createClient(process.env.VITE_SUPABASE_URL!, process.env.VITE_SUPABASE_ANON_KEY!);

async function run() {
  const id = 19;
  await sb.from('orders').update({ status: 'preparing', paymentStatus: 'pending' }).eq('id', id);
  console.log('reset → preparing / pending');

  console.log('\n→ Scan: preparing → delivering');
  const a = await sb.from('orders').update({ status: 'delivering' }).eq('id', id).select();
  console.log(`  rows: ${a.data?.length}, status: ${a.data?.[0]?.status}`);

  console.log('\n→ Geliefert: delivering → delivered + paid');
  const b = await sb.from('orders').update({ status: 'delivered', paymentStatus: 'paid' }).eq('id', id).select();
  console.log(`  rows: ${b.data?.length}, status: ${b.data?.[0]?.status}, paymentStatus: ${b.data?.[0]?.paymentStatus}`);

  // reset
  await sb.from('orders').update({ status: 'pending', paymentStatus: 'pending' }).eq('id', id);
  console.log('\nreset → pending');
  process.exit(0);
}
run();
