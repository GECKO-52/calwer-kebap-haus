import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.VITE_SUPABASE_URL!;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY!;

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function test() {
  console.log('Starting INSERT with anon-key...');
  console.log('URL:', SUPABASE_URL);
  console.log('Anon key length:', SUPABASE_ANON_KEY?.length);
  const start = Date.now();

  const insertPromise = supabase
    .from('orders')
    .insert({
      orderNumber: `ORD-DIAGTEST-${Date.now()}`,
      status: 'pending',
      customerName: 'Diag Test',
      customerPhone: '07051 000000',
      deliveryStreet: 'Inselgasse',
      deliveryHouseNumber: '3',
      deliveryPostalCode: '75365',
      deliveryCity: 'Calw',
      subtotal: 1200,
      deliveryFee: 250,
      discount: 0,
      total: 1450,
      paymentMethod: 'cash',
      paymentStatus: 'pending',
    })
    .select()
    .single();

  const timeoutPromise = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('TIMEOUT 10s')), 10_000)
  );

  try {
    const result: any = await Promise.race([insertPromise, timeoutPromise]);
    console.log(`✓ Completed in ${Date.now() - start}ms`);
    console.log('Result:', JSON.stringify(result, null, 2));
  } catch (err: any) {
    console.log(`✗ Failed after ${Date.now() - start}ms`);
    console.log('Error:', err.message);
  }

  process.exit(0);
}

test();
