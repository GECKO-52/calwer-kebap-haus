/**
 * Smoke-Test für Bug-A-Fix: Extras in orderItems persistieren.
 * Legt eine Test-Order + ein Item mit echten Extras an, liest beides zurück.
 */
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.VITE_SUPABASE_ANON_KEY!,
);

async function smoke() {
  const orderNumber = `ORD-SMOKE-EXTRAS-${Date.now()}`;
  console.log(`\n=== INSERT order ${orderNumber} ===`);
  const { data: order, error: orderErr } = await supabase
    .from('orders')
    .insert({
      orderNumber,
      status: 'pending',
      customerName: 'SmokeTest Extras',
      customerPhone: '07051 999999',
      deliveryStreet: 'Inselgasse',
      deliveryHouseNumber: '3',
      deliveryPostalCode: '75365',
      deliveryCity: 'Calw',
      subtotal: 1100,
      deliveryFee: 0,
      discount: 0,
      total: 1100,
      paymentMethod: 'cash',
      paymentStatus: 'pending',
    })
    .select()
    .single();
  if (orderErr) {
    console.log('✗ Order INSERT failed:', orderErr);
    process.exit(1);
  }
  console.log(`✓ Order id=${order.id}`);

  console.log('\n=== INSERT orderItem MIT extras ===');
  const extrasInput = ['ohne Zwiebeln', 'mit Käse (+1,00€)', 'mit Schafskäse (+2,00€)'];
  const { data: items, error: itemErr } = await supabase
    .from('orderItems')
    .insert({
      orderId: order.id,
      productId: 1,
      productName: 'Pizza Truthahn',
      variant: 'Ø 30cm',
      quantity: 1,
      unitPrice: 1100,
      totalPrice: 1100,
      extras: extrasInput,
    })
    .select();
  if (itemErr) {
    console.log('✗ Item INSERT failed:', itemErr);
    process.exit(1);
  }
  console.log(`✓ Item id=${items?.[0].id}`);
  console.log(`  variant geschrieben: ${JSON.stringify(items?.[0].variant)}`);
  console.log(`  extras geschrieben:  ${JSON.stringify(items?.[0].extras)}`);

  console.log('\n=== READBACK ===');
  const { data: readback, error: rbErr } = await supabase
    .from('orderItems')
    .select('id, variant, extras')
    .eq('orderId', order.id);
  if (rbErr) {
    console.log('✗ Readback failed:', rbErr);
    process.exit(1);
  }
  const it = readback?.[0];
  console.log(`  variant gelesen: ${JSON.stringify(it?.variant)}`);
  console.log(`  extras gelesen:  ${JSON.stringify(it?.extras)}`);

  const variantOK = it?.variant === 'Ø 30cm';
  const extrasOK = JSON.stringify(it?.extras) === JSON.stringify(extrasInput);
  console.log(`\nResult: variant ${variantOK ? '✓' : '✗'} | extras ${extrasOK ? '✓' : '✗'}`);
  process.exit(variantOK && extrasOK ? 0 : 1);
}

smoke();
