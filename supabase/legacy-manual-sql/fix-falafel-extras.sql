-- Falafel Extras hinzufügen
UPDATE products SET
  "hasVariants" = true,
  variants = '[
    {"name": "ohne Zwiebeln", "price": 0},
    {"name": "ohne Rotkraut", "price": 0},
    {"name": "ohne Eisbergsalat", "price": 0},
    {"name": "ohne Tomaten", "price": 0},
    {"name": "ohne Mais", "price": 0},
    {"name": "Joghurtsauce", "price": 0},
    {"name": "Ketchup", "price": 0},
    {"name": "Cocktailsauce", "price": 0},
    {"name": "scharfe Sauce", "price": 0}
  ]'
WHERE slug IN ('falafel-teller', 'falafel-im-fladenbrot', 'falafel-im-yufka');

-- Beschreibungen korrigieren
UPDATE products SET description = 'Falafel mit Pommes frites, Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und Sauce nach Wahl'
WHERE slug = 'falafel-teller';

UPDATE products SET description = 'Falafel mit Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und Sauce nach Wahl'
WHERE slug = 'falafel-im-fladenbrot';

UPDATE products SET description = 'Falafel im dünnen Fladenbrot mit Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und Sauce nach Wahl'
WHERE slug = 'falafel-im-yufka';

-- Kontrolle
SELECT name, description, "hasVariants", variants FROM products WHERE "categoryId" = 4;
