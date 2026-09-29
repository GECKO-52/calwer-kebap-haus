#!/usr/bin/env node
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function updateImageUrls() {
  console.log('🔄 Aktualisiere Bildpfade...\n');
  
  // Produkte
  const { data: products } = await supabase.from('products').select('id, name, imageUrl');
  
  if (!products || products.length === 0) {
    console.log('❌ Keine Produkte gefunden\n');
    return;
  }
  
  console.log(`📦 ${products.length} Produkte gefunden\n`);
  
  let updated = 0, skipped = 0;
  
  for (const product of products) {
    if (!product.imageUrl || product.imageUrl.includes('supabase.co')) {
      skipped++;
      continue;
    }
    
    const filename = product.imageUrl.replace('/images/', '');
    const { data } = supabase.storage.from('product-images').getPublicUrl(filename);
    
    if (data?.publicUrl) {
      await supabase.from('products').update({ imageUrl: data.publicUrl }).eq('id', product.id);
      updated++;
      console.log(`✓ ${product.name}`);
    }
  }
  
  // Kategorien
  const { data: categories } = await supabase.from('categories').select('id, name, imageUrl');
  let catUpdated = 0, catSkipped = 0;
  
  if (categories) {
    console.log(`\n📋 ${categories.length} Kategorien gefunden\n`);
    
    for (const cat of categories) {
      if (!cat.imageUrl || cat.imageUrl.includes('supabase.co')) {
        catSkipped++;
        continue;
      }
      
      const filename = cat.imageUrl.replace('/images/', '');
      const { data } = supabase.storage.from('product-images').getPublicUrl(filename);
      
      if (data?.publicUrl) {
        await supabase.from('categories').update({ imageUrl: data.publicUrl }).eq('id', cat.id);
        catUpdated++;
        console.log(`✓ ${cat.name}`);
      }
    }
  }
  
  console.log(`\n✅ Fertig!`);
  console.log(`   Produkte: ${updated} aktualisiert, ${skipped} übersprungen`);
  console.log(`   Kategorien: ${catUpdated} aktualisiert, ${catSkipped} übersprungen\n`);
}

updateImageUrls().catch(console.error);
