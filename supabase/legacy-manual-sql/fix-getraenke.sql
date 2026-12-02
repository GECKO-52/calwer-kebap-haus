-- =====================================================
-- GETRÄNKE FIX – Preise korrigieren + fehlende Artikel
-- Im Supabase SQL Editor ausführen
-- =====================================================

-- 1. BESTEHENDE EINTRÄGE KORRIGIEREN
-- ------------------------------------

-- Cola 0,3l – Name & Preis korrekt (2,50€) ✓ bleibt
UPDATE products SET name = 'Cola 0,3l', description = 'Coca-Cola 0,3l Dose – Preis ohne Pfand'
WHERE slug = 'cola-033';

-- Cola 1,0l – Preis korrigieren: 4,00€ → 3,50€
UPDATE products SET
  name = 'Cola 1,0l',
  description = 'Coca-Cola 1,0l – Preis ohne Pfand',
  "basePrice" = 350
WHERE slug = 'cola-1l';

-- Fanta → Fanta Exotic Mango 0,3l
UPDATE products SET
  name = 'Fanta Exotic Mango 0,3l',
  description = 'Fanta Exotic Mango 0,3l Dose – Preis ohne Pfand'
WHERE slug = 'fanta-033';

-- Sprite – Name & Preis korrekt (2,50€) ✓
UPDATE products SET name = 'Sprite 0,3l', description = 'Sprite 0,3l Dose – Preis ohne Pfand'
WHERE slug = 'sprite-033';

-- Ayran – Preis korrigieren: 2,00€ → 1,50€
UPDATE products SET
  "basePrice" = 150,
  description = 'Ayran 0,25l – Preis ohne Pfand'
WHERE slug = 'ayran';

-- Mineralwasser – umbenennen + Preis 2,00€ → 2,50€
UPDATE products SET
  name = 'Mineralwasser 0,5l',
  slug = 'mineralwasser-05',
  description = 'Stilles Mineralwasser 0,5l – Preis ohne Pfand',
  "basePrice" = 250
WHERE slug = 'wasser-05';

-- Durstlöscher → Tetrapak (Zitrone/Pfirsich/Multivitamin)
UPDATE products SET
  name = 'Tetrapak 0,3l',
  slug = 'tetrapak-03',
  description = 'Tetrapak 0,3l – Zitrone, Pfirsich oder Multivitamin – Preis ohne Pfand',
  "basePrice" = 250
WHERE slug = 'durstloescher';

-- 2. FEHLENDE EINTRÄGE HINZUFÜGEN
-- ------------------------------------

INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES

-- Kleine Dosen (0,3l) – fehlende Sorten
('Cola Light 0,3l',  'cola-light-033',  'Coca-Cola Light 0,3l Dose – Preis ohne Pfand',  250, '/images/cola-dose-033.jpg',  11, true, 2),
('Mezzo Mix 0,3l',   'mezzo-mix-033',   'Mezzo Mix 0,3l Dose – Preis ohne Pfand',         250, '/images/cola-dose-033.jpg',  11, true, 4),

-- Uludag 0,5l
('Uludag 0,5l',      'uludag-05',       'Uludag Mineralwasser 0,5l – Preis ohne Pfand',   250, '/images/wasser-05l.jpg',     11, true, 9),

-- Red Bull 0,25l
('Red Bull 0,25l',   'red-bull-025',    'Red Bull Energy Drink 0,25l – Preis ohne Pfand', 250, '/images/cola-dose-033.jpg',  11, true, 10),

-- Apfelschorle 0,5l
('Apfelschorle 0,5l','apfelschorle-05', 'Apfelschorle 0,5l – Preis ohne Pfand',           250, '/images/wasser-05l.jpg',     11, true, 11),

-- Große Getränke 1,0l – Cola Zero, Mezzo Mix, Sprite (Cola 1L schon vorhanden)
('Cola Zero 1,0l',   'cola-zero-1l',    'Coca-Cola Zero 1,0l – Preis ohne Pfand',          350, '/images/getraenk-1l.jpg',    11, true, 13),
('Mezzo Mix 1,0l',   'mezzo-mix-1l',    'Mezzo Mix 1,0l – Preis ohne Pfand',               350, '/images/getraenk-1l.jpg',    11, true, 14),
('Sprite 1,0l',      'sprite-1l',       'Sprite 1,0l – Preis ohne Pfand',                  350, '/images/getraenk-1l.jpg',    11, true, 15);

-- 3. SORT ORDER AUFRÄUMEN
-- ------------------------------------
UPDATE products SET "sortOrder" = 1  WHERE slug = 'cola-033';
UPDATE products SET "sortOrder" = 2  WHERE slug = 'cola-light-033';
UPDATE products SET "sortOrder" = 3  WHERE slug = 'sprite-033';
UPDATE products SET "sortOrder" = 4  WHERE slug = 'mezzo-mix-033';
UPDATE products SET "sortOrder" = 5  WHERE slug = 'fanta-033';
UPDATE products SET "sortOrder" = 6  WHERE slug = 'ayran';
UPDATE products SET "sortOrder" = 7  WHERE slug = 'mineralwasser-05';
UPDATE products SET "sortOrder" = 8  WHERE slug = 'uludag-05';
UPDATE products SET "sortOrder" = 9  WHERE slug = 'tetrapak-03';
UPDATE products SET "sortOrder" = 10 WHERE slug = 'red-bull-025';
UPDATE products SET "sortOrder" = 11 WHERE slug = 'apfelschorle-05';
UPDATE products SET "sortOrder" = 12 WHERE slug = 'cola-1l';
UPDATE products SET "sortOrder" = 13 WHERE slug = 'cola-zero-1l';
UPDATE products SET "sortOrder" = 14 WHERE slug = 'mezzo-mix-1l';
UPDATE products SET "sortOrder" = 15 WHERE slug = 'sprite-1l';

-- 4. KONTROLLE
-- ------------------------------------
SELECT name, "basePrice", "sortOrder"
FROM products
WHERE "categoryId" = 11
ORDER BY "sortOrder";
