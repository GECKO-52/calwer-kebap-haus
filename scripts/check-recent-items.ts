import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.VITE_SUPABASE_ANON_KEY!,
);

async function check() {
  console.log('=== Letzte 8 Bestellungen ===');
  const { data: orders } = await supabase
    .from('orders')
    .select('id, orderNumber, customerName, createdAt')
    .order('createdAt', { ascending: false })
    .limit(8);
  console.log(JSON.stringify(orders, null, 2));

  if (!orders?.length) return;

  console.log('\n=== Items dazu (mit extras-Spalte) ===');
  const { data: items } = await supabase
    .from('orderItems')
    .select('id, orderId, productName, variant, extras')
    .in('orderId', orders.map(o => o.id));
  console.log(JSON.stringify(items, null, 2));

  console.log('\n=== Welche haben extras populated? ===');
  const withExtras = items?.filter(i => i.extras && (i.extras as any[]).length > 0);
  console.log(`${withExtras?.length ?? 0} von ${items?.length ?? 0} Items haben extras`);
  process.exit(0);
}
check();
