-- =====================================================
-- Pizza-Preise & Größen Update
-- Einheitspreise: 9 € / 10 € / 12 € / 19 € / 26 €
-- Alle 5 Größen als Varianten für alle 21 Pizzen
-- =====================================================

UPDATE products
SET
  "basePrice" = 900,
  variants = '[{"name":"Ø 26cm","price":900},{"name":"Ø 30cm","price":1000},{"name":"Ø 32cm","price":1200},{"name":"Ø 40cm (Familie)","price":1900},{"name":"60x40cm (Party)","price":2600}]',
  "hasVariants" = true
WHERE "categoryId" = 3;
