import 'dotenv/config';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error(
    'VITE_SUPABASE_URL und/oder VITE_SUPABASE_ANON_KEY fehlen. Bitte in .env setzen, bevor dieses Skript läuft.',
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Vollständiges Mapping: slug → imageUrl (beide SQL-Imports abgedeckt)
const IMAGE_MAP: Record<string, string> = {
  // MENÜS (beide Schreibweisen)
  'menue-1-doener':         '/images/menue-1-doener.jpg',
  'menu-1-doener':          '/images/menue-1-doener.jpg',
  'menue-2-pizza':          '/images/menu-2.jpg',
  'menu-2-pizza':           '/images/menu-2.jpg',
  'menue-3-pizza':          '/images/menu-3.jpg',
  'menu-3-pizza':           '/images/menu-3.jpg',
  'kindermenue-1':          '/images/kids-menu-1.jpg',
  'kindermenu-1':           '/images/kids-menu-1.jpg',
  'yufka-menu':             '/images/yufka-menu.jpg',
  // DÖNER
  'jumbo-doener':           '/images/jumbo-doener.jpg',
  'schueler-doener':        '/images/schueler-doener.jpg',
  'doener':                 '/images/doener-kebap-premium.jpg',
  'doener-vegetarisch':     '/images/doener-vegetarisch.jpg',
  'vegetarischer-doener':   '/images/vegetarischer-doener.jpg',
  'yufka-vegetarisch':      '/images/yufka-vegetarisch.jpg',
  'vegetarischer-yufka':    '/images/yufka-vegetarisch.jpg',
  'yufka-doener':           '/images/yufka-doener.jpg',
  'doener-teller':          '/images/doener-teller.jpg',
  'doener-box-pommes':      '/images/doener-box-pommes.jpg',
  'doener-box-mit-pommes-frites': '/images/doener-box-pommes.jpg',
  'doener-box-fleisch':     '/images/doener-box-fleisch.jpg',
  'doener-box':             '/images/doener-box-fleisch.jpg',
  'sucuk-brot':             '/images/sucuk-im-brot.jpg',
  // PIZZA
  'pizza-margherita':       '/images/pizza-margherita.jpg',
  'pizza-truthahn':         '/images/pizza-truthahn.jpg',
  'pizza-putenkeule':       '/images/pizza-putenkeule.jpg',
  'pizza-truthahn-salami':  '/images/pizza-truthahn-salami.jpg',
  'pizza-funghi':           '/images/pizza-funghi.jpg',
  'pizza-sucuk':            '/images/pizza-sucuk.jpg',
  'pizza-quattro-stagioni': '/images/pizza-quattro-stagioni.jpg',
  'pizza-quattro-staigioni':'/images/pizza-quattro-stagioni.jpg',
  'pizza-milano':           '/images/pizza-milano.jpg',
  'pizza-tonno':            '/images/pizza-tonno.jpg',
  'pizza-hawaii':           '/images/pizza-hawaii.jpg',
  'pizza-amore':            '/images/pizza-amore.jpg',
  'pizza-vier-jahreszeiten':'/images/pizza-4-jahreszeiten.jpg',
  'pizza-4-jahreszeiten':   '/images/pizza-4-jahreszeiten.jpg',
  'pizza-mozzarella':       '/images/pizza-mozzarella.jpg',
  'pizza-doener':           '/images/pizza-doener.jpg',
  'pizza-calwer':           '/images/pizza-calwer.jpg',
  'pizza-wunderbar':        '/images/pizza-wunderbar.jpg',
  'pizza-vegetarisch':      '/images/pizza-vegetarisch.jpg',
  'vegetarische-pizza':     '/images/pizza-vegetarisch.jpg',
  'pizza-diavolo':          '/images/pizza-diavolo.jpg',
  'pizza-al-capone':        '/images/pizza-al-capone.jpg',
  'pizza-sardegna':         '/images/pizza-sardegna.jpg',
  'pizza-special':          '/images/pizza-special.jpg',
  // CALZONE
  'calzone-super':                '/images/calzone-super.jpg',
  'vegetarische-calzone':         '/images/vegetarische-calzone.jpg',
  'calzone-italia-mozzarella':    '/images/calzone-italia-mozzarella.jpg',
  'calzone-calwer':               '/images/calzone-calwer.jpg',
  // FALAFEL
  'falafel-teller':         '/images/falafel-teller.jpg',
  'falafel-im-fladenbrot':  '/images/falafel-fladenbrot.jpg',
  'falafel-im-yufka':       '/images/falafel-yufka.jpg',
  // PIDE & TEIGGERICHTE
  'pide-mit-kaese':         '/images/pide-kaese.jpg',
  'pide-mit-spinat-und-kaese': '/images/pide-spinat-kaese.jpg',
  'pide-mit-hackfleisch':   '/images/pide-hackfleisch.jpg',
  'pide-mit-doenerfleisch': '/images/pide-doenerfleisch.jpg',
  'pide-mit-sucuk':         '/images/pide-sucuk.jpg',
  'lahmacun':               '/images/lahmacun-klassisch.jpg',
  'lahmacun-klassisch':     '/images/lahmacun-klassisch.jpg',
  'lahmacun-mit-salat':     '/images/lahmacun-salat.jpg',
  'lahmacun-mit-doenerfleisch': '/images/lahmacun-doenerfleisch.jpg',
  'lahmacun-mit-kaese-und-doenerfleisch': '/images/lahmacun-kaese-doenerfleisch.jpg',
  // POMMES
  'pommes-frites':          '/images/pommes-frites.jpg',
  'pommes-frites-salat-box':'/images/pommes-frites.jpg',
  // SALATE
  'salat-nizza':            '/images/gemischter-salat.jpg',
  'gemischter-salat':       '/images/gemischter-salat.jpg',
  'hirtensalat':            '/images/gemischter-salat.jpg',
  // SAUCEN (beide Schreibweisen)
  'ketchup-dip':            '/images/pommes-frites.jpg',
  'mayonnaise-dip':         '/images/pommes-frites.jpg',
  'cocktailsauce-dip':      '/images/pommes-frites.jpg',
  'joghurtsauce-dip':       '/images/pommes-frites.jpg',
  'scharfe-sauce-dip':      '/images/pommes-frites.jpg',
  'ketchup':                '/images/pommes-frites.jpg',
  'mayonnaise':             '/images/pommes-frites.jpg',
  'cocktailsauce-scharf':   '/images/pommes-frites.jpg',
  'joghurtsauce':           '/images/pommes-frites.jpg',
  'cocktail-sauce-ohne-scharf': '/images/pommes-frites.jpg',
  // GETRÄNKE
  'cola-033':               '/images/cola-dose-033.jpg',
  'cola-1l':                '/images/getraenk-1l.jpg',
  'fanta-033':              '/images/fanta-dose-033.jpg',
  'sprite-033':             '/images/sprite-dose.jpg',
  'ayran':                  '/images/ayran.jpg',
  'wasser-05':              '/images/wasser-05l.jpg',
  'durstloescher':          '/images/getraenk-125l.jpg',
};

async function run() {
  // 1. Fetch ALL products with placeholder images
  const { data: products, error: fetchError } = await supabase
    .from('products')
    .select('id, name, slug, imageUrl')
    .like('imageUrl', '%placeholder%');

  if (fetchError) {
    console.error('Fetch error:', fetchError.message);
    process.exit(1);
  }

  console.log(`Found ${products?.length ?? 0} products with placeholder images`);

  let ok = 0, fail = 0, skipped = 0;

  for (const product of products ?? []) {
    const newImage = IMAGE_MAP[product.slug];

    if (!newImage) {
      console.log(`⚠️  No mapping for slug: ${product.slug} (${product.name})`);
      skipped++;
      continue;
    }

    const { error } = await supabase
      .from('products')
      .update({ imageUrl: newImage })
      .eq('id', product.id);

    if (error) {
      console.log(`❌ [${product.slug}] ${product.name}: ${error.message}`);
      fail++;
    } else {
      console.log(`✅ [${product.slug}] → ${newImage}`);
      ok++;
    }
  }

  console.log(`\nDone: ${ok} updated, ${fail} failed, ${skipped} skipped (unknown slug)`);

  // 2. Final check
  const { data: remaining } = await supabase
    .from('products')
    .select('name, slug, imageUrl')
    .like('imageUrl', '%placeholder%');

  if (remaining && remaining.length > 0) {
    console.log('\n⚠️  Noch mit Placeholders:');
    remaining.forEach(p => console.log(`  slug="${p.slug}" name="${p.name}"`));
  } else {
    console.log('\n🎉 Alle Bilder korrekt – keine Placeholder mehr!');
  }
}

run();
