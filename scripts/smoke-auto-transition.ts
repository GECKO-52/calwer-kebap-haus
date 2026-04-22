/**
 * Simuliert die "Annehmen" → 2s → "In Zubereitung" Kette per direkten DB-Calls.
 * Beweist dass die DB-Transitionen ohne Fehler durchgehen.
 * UI-Timing-Logik liegt in Orders.tsx — hier nur DB-Pfad.
 */
import { createClient } from '@supabase/supabase-js';

const sb = createClient(process.env.VITE_SUPABASE_URL!, process.env.VITE_SUPABASE_ANON_KEY!);

async function run() {
  // Order 19 als Testkandidat
  const id = 19;
  await sb.from('orders').update({ status: 'pending' }).eq('id', id);
  console.log('reset to pending');

  console.log('→ Annehmen (pending → confirmed)');
  const a = await sb.from('orders').update({ status: 'confirmed' }).eq('id', id).select();
  console.log(`  rows: ${a.data?.length}, status now: ${a.data?.[0]?.status}`);

  console.log('… warte 2000 ms (Auto-Timer simulieren) …');
  await new Promise(r => setTimeout(r, 2000));

  console.log('→ Auto-Transition (confirmed → preparing)');
  const b = await sb.from('orders').update({ status: 'preparing' }).eq('id', id).select();
  console.log(`  rows: ${b.data?.length}, status now: ${b.data?.[0]?.status}`);

  // back to pending damit die Demo-Card wieder neu ist
  await sb.from('orders').update({ status: 'pending' }).eq('id', id);
  console.log('reset to pending');
  process.exit(0);
}
run();
