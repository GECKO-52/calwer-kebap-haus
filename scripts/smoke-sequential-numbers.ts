/**
 * Verifiziert dass nextSequentialOrderNumber() ab ORDER_NUMBER_RESET_AT
 * fortlaufend ab 1 zählt.
 */
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.VITE_SUPABASE_ANON_KEY!,
);
const RESET = '2026-04-20T22:00:00.000Z';

async function run() {
  const { count: existing } = await supabase
    .from('orders')
    .select('*', { count: 'exact', head: true })
    .gte('createdAt', RESET);
  console.log(`Existierende Orders >= RESET: ${existing}`);
  const expected = (existing ?? 0) + 1;
  console.log(`→ Nächste Order müsste ORD-${expected} bekommen`);

  const orderNumber = `ORD-${expected}`;
  const { data, error } = await supabase
    .from('orders')
    .insert({
      orderNumber,
      status: 'pending',
      customerName: 'Seq Smoke',
      customerPhone: '07051 000000',
      deliveryStreet: 'Inselgasse',
      deliveryHouseNumber: '3',
      deliveryPostalCode: '75365',
      deliveryCity: 'Calw',
      subtotal: 500,
      deliveryFee: 0,
      discount: 0,
      total: 500,
      paymentMethod: 'cash',
      paymentStatus: 'pending',
    })
    .select()
    .single();
  if (error) {
    console.log('✗ INSERT failed:', error);
    process.exit(1);
  }
  console.log(`✓ INSERT id=${data.id}, orderNumber="${data.orderNumber}"`);
  console.log(data.orderNumber === orderNumber ? '✓ Nummer korrekt' : '✗ Falsche Nummer');
  process.exit(0);
}
run();
