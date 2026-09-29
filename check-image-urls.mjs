#!/usr/bin/env node
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

async function checkImageUrls() {
  console.log('🔍 Prüfe Bildpfade in der Datenbank...\n');
  
  const { data: products } = await supabase
    .from('products')
    .select('id, name, imageUrl')
    .limit(10);
  
  console.log('�� Beispiel-Produkte:\n');
  products.forEach(p => {
    console.log(`${p.name}:`);
    console.log(`  ${p.imageUrl}\n`);
  });
  
  const { data: categories } = await supabase
    .from('categories')
    .select('id, name, imageUrl')
    .limit(5);
  
  console.log('\n📋 Beispiel-Kategorien:\n');
  categories.forEach(c => {
    console.log(`${c.name}:`);
    console.log(`  ${c.imageUrl}\n`);
  });
}

checkImageUrls().catch(console.error);
