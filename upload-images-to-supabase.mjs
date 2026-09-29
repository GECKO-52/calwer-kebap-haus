#!/usr/bin/env node
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function uploadImages() {
  console.log('📸 Lade Bilder zu Supabase hoch...\n');
  
  const imagesDir = path.join(__dirname, 'client', 'public', 'images');
  const files = fs.readdirSync(imagesDir).filter(f => 
    f.endsWith('.jpg') || f.endsWith('.png') || f.endsWith('.webp')
  );
  
  console.log(`Gefunden: ${files.length} Bilder\n`);
  
  let uploaded = 0, skipped = 0, errors = 0;
  
  for (const file of files) {
    const { data: existing } = await supabase.storage
      .from('product-images')
      .list('', { search: file });
    
    if (existing?.length > 0) {
      skipped++;
      process.stdout.write('.');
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
    
    if (error) {
      errors++;
      process.stdout.write('✗');
    } else {
      uploaded++;
      process.stdout.write('✓');
    }
    
    if ((uploaded + skipped + errors) % 50 === 0) {
      console.log(` ${uploaded + skipped + errors}/${files.length}`);
    }
  }
  
  console.log(`\n\n✅ Fertig!`);
  console.log(`   Hochgeladen: ${uploaded}`);
  console.log(`   Übersprungen: ${skipped}`);
  console.log(`   Fehler: ${errors}\n`);
}

uploadImages().catch(console.error);
