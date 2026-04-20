import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY!;
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function test() {
  console.log('=== Test 1: Lese orders mit anon ===');
  const { data: orders, error: ordersErr } = await supabase
    .from('orders')
    .select('id, orderNumber, customerName, status')
    .order('createdAt', { ascending: false })
    .limit(5);
  if (ordersErr) console.log('Orders ERROR:', ordersErr);
  else console.log(`✓ ${orders?.length} orders gelesen`);
  console.log(JSON.stringify(orders, null, 2));

  console.log('\n=== Test 2: Lese orderItems mit anon ===');
  const orderIds = orders?.map(o => o.id) || [];
  if (orderIds.length === 0) {
    console.log('Keine orders → kein Test möglich');
    return;
  }
  const { data: items, error: itemsErr } = await supabase
    .from('orderItems')
    .select('*')
    .in('orderId', orderIds);
  if (itemsErr) console.log('Items ERROR:', itemsErr);
  else console.log(`✓ ${items?.length} items gelesen`);
  console.log(JSON.stringify(items, null, 2));

  console.log('\n=== Test 3: UPDATE auf orders mit anon (idempotent) ===');
  if (orders && orders.length > 0) {
    const testId = orders[0].id;
    const currentStatus = orders[0].status;
    const { data: updateData, error: updateErr } = await supabase
      .from('orders')
      .update({ status: currentStatus })
      .eq('id', testId)
      .select();
    if (updateErr) {
      console.log('UPDATE ERROR:', updateErr);
    } else {
      console.log(`✓ UPDATE auf order ${testId} (status=${currentStatus}) ausgeführt`);
      console.log(`  rows returned: ${updateData?.length ?? 0}`);
      if ((updateData?.length ?? 0) === 0) {
        console.log('  ⚠️ 0 rows zurück — RLS USING-Filter blockt SELECT-Teil oder UPDATE wirkungslos');
      }
    }
  }

  process.exit(0);
}

test();
