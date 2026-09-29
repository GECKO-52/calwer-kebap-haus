#!/usr/bin/env node
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

// Mapping von Produktnamen zu Bilddateinamen
const productImageMap = {
  // Pizzen
  'Pizza Margherita': 'pizza-margherita.jpg',
  'Pizza Truthahn': 'pizza-truthahn.jpg',
  'Pizza Putenkeule': 'pizza-putenkeule.jpg',
  'Pizza Truthahn-Salami': 'pizza-truthahn-salami.jpg',
  'Pizza Funghi': 'pizza-funghi.jpg',
  'Pizza Sucuk': 'pizza-sucuk.jpg',
  'Pizza Quattro Stagioni': 'pizza-quattro-stagioni.jpg',
  'Pizza Milano': 'pizza-milano.jpg',
  'Pizza Tonno': 'pizza-tonno.jpg',
  'Pizza Hawaii': 'pizza-hawaii.jpg',
  'Pizza Amore': 'pizza-amore.jpg',
  'Pizza Vier Jahreszeiten': 'pizza-4-jahreszeiten.jpg',
  'Pizza Mozzarella': 'pizza-mozzarella.jpg',
  'Pizza Döner': 'pizza-doener.jpg',
  'Pizza Calwer (scharf)': 'pizza-calwer.jpg',
  'Pizza Wunderbar': 'pizza-wunderbar.jpg',
  'Pizza Vegetarisch': 'pizza-vegetarisch.jpg',
  'Pizza Diavolo': 'pizza-diavolo.jpg',
  'Pizza Al Capone': 'pizza-al-capone.jpg',
  'Pizza Sardegna': 'pizza-sardegna.jpg',
  'Pizza Special': 'pizza-special.jpg',
  
  // Menüs
  'Menü 1 - Döner': 'menu-1.jpg',
  'Menü 2 - Pizza': 'menu-2.jpg',
  'Menü 3 - Pizza': 'menu-3.jpg',
  'Kindermenü 1': 'kids-menu-1.jpg',
  
  // Döner
  'Jumbo Döner': 'jumbo-doener.jpg',
  'Schüler Döner': 'schueler-doener.jpg',
  'Döner': 'doener-kebap.jpg',
  'Döner vegetarisch': 'vegetarischer-doener.jpg',
  'Yufka vegetarisch mit Salat': 'yufka-vegetarisch.jpg',
  'Yufka Döner mit Salat': 'yufka-doener.jpg',
  'Döner Teller': 'doener-teller.jpg',
  'Döner Box mit Pommes und Dönerfleisch': 'doener-box-pommes.jpg',
  'Döner Box nur mit Fleisch': 'doener-box-fleisch.jpg',
  'Sucuk Brot': 'sucuk-im-brot.jpg',
  
  // Falafel
  'Falafel-Teller': 'falafel-teller.jpg',
  'Falafel im Fladenbrot': 'falafel-fladenbrot.jpg',
  'Falafel im Yufka': 'falafel-yufka.jpg',
  
  // Pide
  'Pide mit Käse': 'pide-kaese.jpg',
  'Pide mit Spinat und Käse': 'pide-spinat-kaese.jpg',
  'Pide mit Hackfleisch': 'pide-hackfleisch.jpg',
  'Pide mit Dönerfleisch': 'pide-doenerfleisch.jpg',
  'Lahmacun': 'lahmacun.jpg',
  
  // Calzone
  'Calzone Super (Ø 30cm)': 'calzone-super.jpg',
  'Vegetarische Calzone (Ø 30cm)': 'vegetarische-calzone.jpg',
  'Calzone Italia Mozzarella (Ø 30cm)': 'calzone-italia-mozzarella.jpg',
  'Calzone Calwer (Ø 30cm)': 'calzone-calwer.jpg',
  
  // Pommes
  'Pommes frites': 'pommes-frites.jpg',
  'Pommes frites-Salat Box': 'pommes-frites.jpg',
  
  // Salate
  'Salat Nizza': 'gemischter-salat.jpg',
  'Gemischter Salat': 'gemischter-salat.jpg',
  'Hirtensalat': 'gemischter-salat.jpg',
  
  // Getränke
  'Cola 0,33l': 'cola-dose-033.jpg',
  'Cola 1,0l': 'getraenk-1l.jpg',
  'Fanta 0,33l': 'fanta-dose-033.jpg',
  'Sprite 0,33l': 'sprite-dose.jpg',
  'Ayran': 'haydi-ayran.jpg',
  'Wasser 0,5l': 'wasser-05l.jpg',
  'Durstlöscher 0,5l': 'getraenk-125l.jpg',
};

// Kategorie-Bilder
const categoryImageMap = {
  'Menüs': 'menu-1.jpg',
  'Best of the Month': 'doener-kebap-premium.jpg',
  'Pizza': 'pizza-margherita.jpg',
  'Falafel': 'falafel.jpg',
  'Teiggerichte': 'pide-kaese.jpg',
  'Döner': 'doener-kebap.jpg',
  'Calzone': 'calzone-italia-mozzarella.jpg',
  'Pommes': 'pommes-frites.jpg',
  'Salate': 'gemischter-salat.jpg',
  'Saucen / Dips': 'pommes-frites.jpg',
  'Alkoholfreie Getränke': 'cola-dose-033.jpg',
};

async function fixImageUrls() {
  console.log('🔧 Behebe Bildpfade...\n');
  
  // Produkte aktualisieren
  const { data: products } = await supabase.from('products').select('id, name');
  
  let productUpdated = 0;
  let productNotFound = 0;
  
  for (const product of products) {
    const imageName = productImageMap[product.name];
    
    if (imageName) {
      const { data } = supabase.storage.from('product-images').getPublicUrl(imageName);
      
      await supabase
        .from('products')
        .update({ imageUrl: data.publicUrl })
        .eq('id', product.id);
      
      productUpdated++;
      console.log(`✓ ${product.name} → ${imageName}`);
    } else {
      productNotFound++;
      console.log(`⚠️  ${product.name} - Kein Bild gefunden`);
    }
  }
  
  console.log(`\n📦 Produkte: ${productUpdated} aktualisiert, ${productNotFound} ohne Bild\n`);
  
  // Kategorien aktualisieren
  const { data: categories } = await supabase.from('categories').select('id, name');
  
  let categoryUpdated = 0;
  
  for (const category of categories) {
    const imageName = categoryImageMap[category.name];
    
    if (imageName) {
      const { data } = supabase.storage.from('product-images').getPublicUrl(imageName);
      
      await supabase
        .from('categories')
        .update({ imageUrl: data.publicUrl })
        .eq('id', category.id);
      
      categoryUpdated++;
      console.log(`✓ ${category.name} → ${imageName}`);
    }
  }
  
  console.log(`\n📋 Kategorien: ${categoryUpdated} aktualisiert\n`);
  console.log('✅ Fertig! Lade die Seite neu, um die Bilder zu sehen.\n');
}

fixImageUrls().catch(console.error);
