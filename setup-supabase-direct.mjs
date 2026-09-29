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

console.log('🚀 Starte vollständige Supabase-Integration...\n');
console.log('📍 Projekt:', supabaseUrl.match(/https:\/\/([^.]+)/)[1], '\n');

// Schritt 1: Prüfe Verbindung
async function testConnection() {
  console.log('🔌 [1/6] Teste Verbindung...');
  try {
    const { data, error } = await supabase.from('categories').select('count').limit(1);
    if (error && error.code === '42P01') {
      console.log('   ⚠️  Tabellen existieren noch nicht\n');
      return false;
    }
    console.log('   ✅ Verbindung erfolgreich\n');
    return true;
  } catch (error) {
    console.log('   ⚠️  Tabellen müssen erstellt werden\n');
    return false;
  }
}

// Schritt 2: Storage Bucket
async function setupStorage() {
  console.log('📦 [2/6] Storage Bucket...');
  try {
    const { data: buckets } = await supabase.storage.listBuckets();
    const exists = buckets?.some(b => b.name === 'product-images');
    
    if (exists) {
      console.log('   ✅ Bucket existiert\n');
      return true;
    }
    
    const { error } = await supabase.storage.createBucket('product-images', {
      public: true,
      fileSizeLimit: 5242880,
      allowedMimeTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    });
    
    if (error) {
      console.log('   ⚠️  Bucket-Fehler (möglicherweise Berechtigungsproblem)');
      console.log('   💡 Erstelle Bucket manuell im Dashboard\n');
      return false;
    }
    
    console.log('   ✅ Bucket erstellt\n');
    return true;
  } catch (error) {
    console.log('   ⚠️  Fehler:', error.message, '\n');
    return false;
  }
}

// Schritt 3: Bilder hochladen
async function uploadImages() {
  console.log('📸 [3/6] Lade Bilder hoch...');
  const imagesDir = path.join(__dirname, 'client', 'public', 'images');
  
  if (!fs.existsSync(imagesDir)) {
    console.log('   ❌ Bilder-Verzeichnis nicht gefunden\n');
    return false;
  }
  
  const files = fs.readdirSync(imagesDir).filter(f => 
    f.endsWith('.jpg') || f.endsWith('.png') || f.endsWith('.webp')
  );
  
  console.log(`   📁 ${files.length} Bilder gefunden`);
  
  let uploaded = 0, skipped = 0, errors = 0;
  
  for (const file of files) {
    try {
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
      
      if (error) {
        errors++;
      } else {
        uploaded++;
        if (uploaded % 25 === 0) {
          console.log(`   ⏳ ${uploaded}/${files.length}...`);
        }
      }
    } catch (error) {
      errors++;
    }
  }
  
  console.log(`   ✅ Hochgeladen: ${uploaded}, Übersprungen: ${skipped}, Fehler: ${errors}\n`);
  return uploaded > 0 || skipped > 0;
}

// Schritt 4: Kategorien erstellen
async function createCategories() {
  console.log('📋 [4/6] Erstelle Kategorien...');
  
  const categories = [
    { id: 1, name: 'Menüs', slug: 'menues', description: 'Unsere beliebten Menü-Kombinationen', imageUrl: '/images/menu-1.jpg', sortOrder: 1, isActive: true },
    { id: 2, name: 'Döner & Kebap', slug: 'doener-kebap', description: 'Frisch vom Drehspieß', imageUrl: '/images/doener-kebap.jpg', sortOrder: 2, isActive: true },
    { id: 3, name: 'Pizza', slug: 'pizza', description: 'Knusprige Pizzen aus dem Steinofen', imageUrl: '/images/pizza-margherita.jpg', sortOrder: 3, isActive: true },
    { id: 4, name: 'Falafel', slug: 'falafel', description: 'Vegetarische Köstlichkeiten', imageUrl: '/images/falafel.jpg', sortOrder: 4, isActive: true },
    { id: 5, name: 'Teiggerichte / Pide', slug: 'teiggerichte-pide', description: 'Türkische Spezialitäten', imageUrl: '/images/pide-kaese.jpg', sortOrder: 5, isActive: true },
    { id: 6, name: 'Schüler-Menü', slug: 'schueler-menue', description: 'Spezielle Angebote für Schüler', imageUrl: '/images/schueler-doener.jpg', sortOrder: 6, isActive: true },
    { id: 7, name: 'Calzone', slug: 'calzone', description: 'Gefüllte Pizza-Taschen', imageUrl: '/images/calzone-italia-mozzarella.jpg', sortOrder: 7, isActive: true },
    { id: 8, name: 'Pommes', slug: 'pommes', description: 'Knusprige Pommes frites', imageUrl: '/images/pommes-frites.jpg', sortOrder: 8, isActive: true },
    { id: 9, name: 'Salate', slug: 'salate', description: 'Frische Salate', imageUrl: '/images/gemischter-salat.jpg', sortOrder: 9, isActive: true },
    { id: 10, name: 'Saucen / Dips', slug: 'saucen-dips', description: 'Leckere Saucen und Dips', imageUrl: '/images/placeholder-sauce.jpg', sortOrder: 10, isActive: true },
    { id: 11, name: 'Alkoholfreie Getränke', slug: 'alkoholfreie-getraenke', description: 'Erfrischende Getränke', imageUrl: '/images/cola-dose-033.jpg', sortOrder: 11, isActive: true }
  ];
  
  try {
    // Prüfe ob Kategorien existieren
    const { data: existing } = await supabase.from('categories').select('id').limit(1);
    
    if (existing && existing.length > 0) {
      console.log('   ✅ Kategorien existieren bereits\n');
      return true;
    }
    
    // Füge Kategorien ein
    const { error } = await supabase.from('categories').insert(categories);
    
    if (error) {
      console.log('   ❌ Fehler:', error.message, '\n');
      return false;
    }
    
    console.log(`   ✅ ${categories.length} Kategorien erstellt\n`);
    return true;
  } catch (error) {
    console.log('   ❌ Fehler:', error.message, '\n');
    return false;
  }
}

// Schritt 5: Produkte zählen
async function checkProducts() {
  console.log('📦 [5/6] Prüfe Produkte...');
  
  try {
    const { data, error } = await supabase.from('products').select('id', { count: 'exact' });
    
    if (error) {
      console.log('   ⚠️  Produkte-Tabelle nicht verfügbar\n');
      return false;
    }
    
    console.log(`   📊 ${data?.length || 0} Produkte gefunden\n`);
    return true;
  } catch (error) {
    console.log('   ⚠️  Fehler:', error.message, '\n');
    return false;
  }
}

// Schritt 6: Bildpfade aktualisieren
async function updateImagePaths() {
  console.log('🔄 [6/6] Aktualisiere Bildpfade...');
  
  try {
    // Produkte
    const { data: products } = await supabase.from('products').select('id, imageUrl');
    
    if (!products || products.length === 0) {
      console.log('   ⚠️  Keine Produkte zum Aktualisieren\n');
      return true;
    }
    
    let updated = 0;
    
    for (const product of products) {
      if (!product.imageUrl || product.imageUrl.includes('supabase.co')) continue;
      
      const filename = product.imageUrl.replace('/images/', '').replace('placeholder-', '');
      const { data } = supabase.storage.from('product-images').getPublicUrl(filename);
      
      if (data?.publicUrl) {
        await supabase.from('products').update({ imageUrl: data.publicUrl }).eq('id', product.id);
        updated++;
      }
    }
    
    // Kategorien
    const { data: categories } = await supabase.from('categories').select('id, imageUrl');
    let catUpdated = 0;
    
    if (categories) {
      for (const cat of categories) {
        if (!cat.imageUrl || cat.imageUrl.includes('supabase.co')) continue;
        
        const filename = cat.imageUrl.replace('/images/', '');
        const { data } = supabase.storage.from('product-images').getPublicUrl(filename);
        
        if (data?.publicUrl) {
          await supabase.from('categories').update({ imageUrl: data.publicUrl }).eq('id', cat.id);
          catUpdated++;
        }
      }
    }
    
    console.log(`   ✅ Produkte: ${updated}, Kategorien: ${catUpdated}\n`);
    return true;
  } catch (error) {
    console.log('   ⚠️  Fehler:', error.message, '\n');
    return false;
  }
}

// Hauptfunktion
async function main() {
  console.log('═══════════════════════════════════════════════════════════');
  console.log('  CALWER KEBAP HAUS - SUPABASE INTEGRATION');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  const tablesExist = await testConnection();
  
  if (!tablesExist) {
    console.log('⚠️  WICHTIG: Datenbank-Tabellen müssen zuerst erstellt werden!\n');
    console.log('📋 Schritte:');
    console.log('   1. Öffne: https://supabase.com/dashboard/project/ufakcslseaeqmvtpnrqe/editor');
    console.log('   2. Klicke auf "SQL Editor"');
    console.log('   3. Erstelle eine neue Query');
    console.log('   4. Kopiere den Inhalt von "supabase-official.sql"');
    console.log('   5. Führe das SQL aus (Run)');
    console.log('   6. Starte dieses Script erneut\n');
    process.exit(0);
  }
  
  await setupStorage();
  await uploadImages();
  await createCategories();
  await checkProducts();
  await updateImagePaths();
  
  console.log('═══════════════════════════════════════════════════════════');
  console.log('  🎉 INTEGRATION ABGESCHLOSSEN!');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  console.log('🔗 Nützliche Links:');
  console.log('   Dashboard: https://supabase.com/dashboard/project/ufakcslseaeqmvtpnrqe');
  console.log('   Storage: https://supabase.com/dashboard/project/ufakcslseaeqmvtpnrqe/storage/buckets');
  console.log('   Database: https://supabase.com/dashboard/project/ufakcslseaeqmvtpnrqe/editor\n');
  
  console.log('🚀 Nächste Schritte:');
  console.log('   1. Überprüfe die Daten im Supabase Dashboard');
  console.log('   2. Teste die Anwendung: pnpm dev');
  console.log('   3. Prüfe die Menüanzeige und Bilder\n');
}

main().catch(error => {
  console.error('\n❌ Fehler:', error.message);
  process.exit(1);
});
