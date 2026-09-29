-- Migration: Fehlende Produkte hinzufügen
-- Ausführen wenn Supabase wieder aktiv ist (Rechnung bezahlen!)
-- Datum: 2026-06-16

-- ─── Pommes (Kategorie "Pommes" = categoryId 8, slug 'pommes') ───────────
-- Erst Kategorie-ID prüfen:
-- SELECT id, name, slug FROM categories WHERE slug = 'pommes';

INSERT INTO products (
  "categoryId", name, slug, description, "basePrice",
  "imageUrl", "hasVariants", "isAvailable", "isFeatured", "sortOrder"
)
VALUES
  (
    (SELECT id FROM categories WHERE slug = 'pommes' LIMIT 1),
    'Pommes Klein', 'pommes-klein',
    'Knusprige Pommes frites, klein',
    400,  -- 4,00 €
    '/images/pommes-klein.jpg',
    false, true, false, 10
  ),
  (
    (SELECT id FROM categories WHERE slug = 'pommes' LIMIT 1),
    'Pommes Groß', 'pommes-gross',
    'Knusprige Pommes frites, groß',
    600,  -- 6,00 €
    '/images/pommes-gross.jpg',
    false, true, false, 20
  )
ON CONFLICT (slug) DO UPDATE SET
  "basePrice" = EXCLUDED."basePrice",
  "isAvailable" = true;

-- ─── Fehlende Döner-Produkte ─────────────────────────────────────────────
INSERT INTO products (
  "categoryId", name, slug, description, "basePrice",
  "imageUrl", "hasVariants", "isAvailable", "isFeatured", "sortOrder"
)
VALUES
  (
    (SELECT id FROM categories WHERE slug = 'doener' OR slug = 'döner' LIMIT 1),
    'Jumbo Döner', 'jumbo-doener',
    'Extra großer Döner im Fladenbrot mit Fleisch, Salat und Sauce',
    1100,  -- 11,00 €
    '/images/jumbo-doener.jpg',
    false, true, false, 15
  ),
  (
    (SELECT id FROM categories WHERE slug = 'doener' OR slug = 'döner' LIMIT 1),
    'Döner-Box mit Pommes', 'doener-box-pommes',
    'Döner-Fleisch mit Pommes in einer Box',
    800,  -- 8,00 €
    '/images/doener-box.jpg',
    false, true, false, 50
  ),
  (
    (SELECT id FROM categories WHERE slug = 'doener' OR slug = 'döner' LIMIT 1),
    'Döner-Box nur Fleisch', 'doener-box-fleisch',
    'Döner-Fleisch pur in einer Box ohne Beilage',
    900,  -- 9,00 €
    '/images/doener-box-fleisch.jpg',
    false, true, false, 55
  )
ON CONFLICT (slug) DO UPDATE SET
  "basePrice" = EXCLUDED."basePrice",
  "isAvailable" = true;

-- ─── Hirtensalat (falls fehlend) ─────────────────────────────────────────
INSERT INTO products (
  "categoryId", name, slug, description, "basePrice",
  "imageUrl", "hasVariants", "isAvailable", "isFeatured", "sortOrder"
)
VALUES
  (
    (SELECT id FROM categories WHERE slug = 'salate' LIMIT 1),
    'Hirtensalat', 'hirtensalat',
    'Frischer Salat mit Schafskäse und Oliven',
    800,  -- 8,00 €
    '/images/hirtensalat.jpg',
    false, true, false, 30
  )
ON CONFLICT (slug) DO UPDATE SET
  "basePrice" = EXCLUDED."basePrice",
  "isAvailable" = true;

-- ─── Alle Produkte aktiv setzen ──────────────────────────────────────────
-- UPDATE products SET "isAvailable" = true WHERE "isAvailable" = false;

-- ─── Kontrolle ───────────────────────────────────────────────────────────
SELECT c.name as kategorie, p.name, p."basePrice"/100.0 || ' €' as preis, p."isAvailable"
FROM products p
JOIN categories c ON p."categoryId" = c.id
ORDER BY c."sortOrder", p."sortOrder";
