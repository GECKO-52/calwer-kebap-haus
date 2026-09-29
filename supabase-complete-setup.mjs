#!/usr/bin/env node
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Supabase-Konfiguration fehlt');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

console.log('🚀 Starte Supabase Setup...\n');

async function createStorageBucket() {
  console.log('📦 [1/4] Storage Bucket...');
  const { data: buckets } = await supabase.storage.listBuckets();
  const exists = buckets?.some(b => b.name === 'product-images');
  
  if (exists) {
    console.log('   ✅ Bucket existiert bereits\n');
    return true;
  }
  
  const { error } = await supabase.storage.createBucket('product-images', {
    public: true,
    fileSizeLimit: 5242880,
    allowedMimeTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
  });
  
  if (error) {
    console.error('   ❌ Fehler:', error.message);
    return false;
  }
  
  console.log('   ✅ Bucket erstellt\n');
  return true;
}

async function uploadImages() {
  console.log('📸 [2/4] Lade Bilder hoch...');
  const imagesDir = path.join(__dirname, 'client', 'public', 'images');
  const files = fs.readdirSync(imagesDir).filter(f => 
    f.endsWith('.jpg') || f.endsWith('.png') || f.endsWith('.webp')
  );
  
  console.log(`   📁 ${files.length} Bilder gefunden`);
  
  let uploaded = 0, skipped = 0;
  
  for (const file of files) {
    const { data: existing } = await supabase.storage
      .from('product-images')
      .list('', { search: file });
    
    if (existing?.length > 0) {
      skipped++;
      continue;
    }
    
    const filePath = path.join(imagesDir, file);
    const fileBuffer = fs.readFileSync(filePath);
    
    const { error } = await supabase.storage
      .from('product-images')
      .upload(file, fileBuffer, {
        contentType: `image/${file.split('.').pop()}`,
        upsert: false
      });
    
    if (!error) {
      uploaded++;
      if (uploaded % 20 === 0) {
        console.log(`   ⏳ ${uploaded}/${files.length}...`);
      }
    }
  }
  
  console.log(`   ✅ Hochgeladen: ${uploaded}, Übersprungen: ${skipped}\n`);
  return true;
}

async function checkDatabase() {
  console.log('🗄️  [3/4] Prüfe Datenbank...');
  const { data: categories } = await supabase.from('categories').select('id').limit(1);
  const { data: products } = await supabase.from('products').select('id').limit(1);
  
  if (!categories || !products) {
    console.log('   ⚠️  Tabellen fehlen - führe supabase-official.sql aus\n');
    return false;
  }
  
  console.log('   ✅ Tabellen vorhanden\n');
  return true;
}

async function updateImagePaths() {
  console.log('🔄 [4/4] Aktualisiere Bildpfade...');
  
  const { data: products } = await supabase.from('products').select('id, imageUrl');
  
  if (!products) {
    console.log('   ⚠️  Keine Produkte gefunden\n');
    return true;
  }
  
  let updated = 0;
  
  for (const product of products) {
    if (!product.imageUrl || product.imageUrl.includes('supabase.co')) continue;
    
    const filename = product.imageUrl.replace('/images/', '').replace('/', '');
    const { data } = supabase.storage.from('product-images').getPublicUrl(filename);
    
    await supabase.from('products').update({ imageUrl: data.publicUrl }).eq('id', product.id);
    updated++;
  }
  
  const { data: categories } = await supabase.from('categories').select('id, imageUrl');
  let catUpdated = 0;
  
  if (categories) {
    for (const cat of categories) {
      if (!cat.imageUrl || cat.imageUrl.includes('supabase.co')) continue;
      
      const filename = cat.imageUrl.replace('/images/', '');
      const { data } = supabase.storage.from('product-images').getPublicUrl(filename);
      
      await supabase.from('categories').update({ imageUrl: data.publicUrl }).eq('id', cat.id);
      catUpdated++;
    }
  }
  
  console.log(`   ✅ Produkte: ${updated}, Kategorien: ${catUpdated}\n`);
  return true;
}

async function main() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('  CALWER KEBAP HAUS - SUPABASE SETUP');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  try {
    await createStorageBucket();
    await uploadImages();
    const dbOk = await checkDatabase();
    if (!dbOk) {
      console.log('⏸️  Bitte richte zuerst die Datenbank ein (supabase-official.sql)\n');
      process.exit(0);
    }
    await updateImagePaths();
    
    console.log('═══════════════════════════════════════════════════════════');
    console.log('  🎉 SETUP ERFOLGREICH!');
    console.log('═══════════════════════════════════════════════════════════\n');
    
  } catch (error) {
    console.error('❌ Fehler:', error.message);
    process.exit(1);
  }
}

main();
