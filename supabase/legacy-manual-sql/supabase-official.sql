-- Calwer Kebap - Offizielle Speisekarte (aus seed-official.mjs)
-- 11 Kategorien, ~50 Produkte

-- ZUERST: Alte Daten löschen
DELETE FROM "orderItems";
DELETE FROM orders;
DELETE FROM products;
DELETE FROM categories;

-- IDs zurücksetzen
ALTER SEQUENCE categories_id_seq RESTART WITH 1;
ALTER SEQUENCE products_id_seq RESTART WITH 1;

-- =====================================================
-- KATEGORIEN (11 Stück)
-- =====================================================
INSERT INTO categories (id, name, slug, "sortOrder", "isActive") VALUES
(1, 'Menüs', 'menues', 1, true),
(2, 'Best of the Month', 'best-of-month', 2, true),
(3, 'Pizza', 'pizza', 3, true),
(4, 'Falafel', 'falafel', 4, true),
(5, 'Teiggerichte', 'teiggerichte', 5, true),
(6, 'Döner', 'doener', 6, true),
(7, 'Calzone', 'calzone', 7, true),
(8, 'Pommes', 'pommes', 8, true),
(9, 'Salate', 'salate', 9, true),
(10, 'Saucen / Dips', 'saucen', 10, true),
(11, 'Alkoholfreie Getränke', 'getraenke', 11, true);

-- =====================================================
-- MENÜS (4 Produkte)
-- =====================================================
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
('Menü 1 - Döner', 'menue-1-doener', '2x Döner + 1x große Pommes + 1x alkoholfreies Getränk (1,25l) nach Wahl', 1950, '/images/placeholder-menu.jpg', 1, true, 1),
('Menü 2 - Pizza', 'menue-2-pizza', '2x Pizza (30cm) + 2 Beilagensalate + 2x alkoholfreie Getränke (0,33l) nach Wahl', 3000, '/images/placeholder-menu.jpg', 1, true, 2),
('Menü 3 - Pizza', 'menue-3-pizza', '1x Pizza (26cm) + 1x Beilagensalat + 1x alkoholfreies Getränk (0,33l) nach Wahl', 1500, '/images/placeholder-menu.jpg', 1, true, 3),
('Kindermenü 1', 'kindermenue-1', '2x Schüler Döner + 1x Pommes frites + 2x Durstlöscher (0,5l) nach Wahl', 1500, '/images/placeholder-menu.jpg', 1, true, 4);

-- =====================================================
-- DÖNER (10 Produkte) - mit Extras
-- =====================================================
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "hasVariants", variants, "isAvailable", "isFeatured", "sortOrder") VALUES
('Jumbo Döner', 'jumbo-doener', 'Brotteig, Dönerfleisch (Kalb), Gurken, Eisbergsalat, Mais, Tomaten, Zwiebeln, Krautsalat & Peperoni (mild)', 1100, '/images/placeholder-doner.jpg', 6, true, '[{"name": "ohne Zwiebeln", "price": 0}, {"name": "ohne Rotkraut", "price": 0}, {"name": "ohne Eisbergsalat", "price": 0}, {"name": "ohne Peperoni", "price": 0}, {"name": "ohne Tomaten", "price": 0}, {"name": "ohne Mais", "price": 0}, {"name": "mit Schafskäse", "price": 100}, {"name": "mit Käse", "price": 50}]', true, true, 1),
('Schüler Döner', 'schueler-doener', 'Brotteig, Dönerfleisch (Kalb), Gurken, Eisbergsalat, Tomaten, Mais, Zwiebeln, Krautsalat & Peperoni (mild)', 700, '/images/placeholder-doner.jpg', 6, true, '[{"name": "ohne Zwiebeln", "price": 0}, {"name": "ohne Rotkraut", "price": 0}, {"name": "ohne Eisbergsalat", "price": 0}, {"name": "ohne Peperoni", "price": 0}, {"name": "ohne Tomaten", "price": 0}, {"name": "ohne Mais", "price": 0}, {"name": "mit Schafskäse", "price": 100}, {"name": "mit Käse", "price": 50}]', true, false, 2),
('Döner', 'doener', 'Brotteig, Dönerfleisch (Kalb), Gurken, Eisbergsalat, Tomaten, Mais, Zwiebeln, Krautsalat & Peperoni (mild)', 900, '/images/placeholder-doner.jpg', 6, true, '[{"name": "ohne Zwiebeln", "price": 0}, {"name": "ohne Rotkraut", "price": 0}, {"name": "ohne Eisbergsalat", "price": 0}, {"name": "ohne Peperoni", "price": 0}, {"name": "ohne Tomaten", "price": 0}, {"name": "ohne Mais", "price": 0}, {"name": "mit Schafskäse", "price": 100}, {"name": "mit Käse", "price": 50}]', true, true, 3),
('Döner vegetarisch', 'doener-vegetarisch', 'Brotteig, Käse, Gurken, Eisbergsalat, Tomaten, Mais, Zwiebeln, Krautsalat & Peperoni (mild)', 700, '/images/placeholder-doner.jpg', 6, true, '[{"name": "ohne Zwiebeln", "price": 0}, {"name": "ohne Rotkraut", "price": 0}, {"name": "ohne Eisbergsalat", "price": 0}, {"name": "ohne Peperoni", "price": 0}, {"name": "ohne Tomaten", "price": 0}, {"name": "ohne Mais", "price": 0}, {"name": "mit Schafskäse", "price": 100}, {"name": "mit Käse", "price": 50}]', true, false, 4),
('Yufka vegetarisch mit Salat', 'yufka-vegetarisch', 'Yufka Brot, Gurken, Eisbergsalat, Tomaten, Mais, Zwiebeln', 800, '/images/placeholder-doner.jpg', 6, true, '[{"name": "ohne Zwiebeln", "price": 0}, {"name": "ohne Rotkraut", "price": 0}, {"name": "ohne Eisbergsalat", "price": 0}, {"name": "ohne Peperoni", "price": 0}, {"name": "ohne Tomaten", "price": 0}, {"name": "ohne Mais", "price": 0}, {"name": "mit Schafskäse", "price": 100}, {"name": "mit Käse", "price": 50}]', true, false, 5),
('Yufka Döner mit Salat', 'yufka-doener', 'Yufka Brot, Dönerfleisch (Kalb), Gurken, Eisbergsalat, Mais, Tomaten, Zwiebeln, Krautsalat & Peperoni (mild)', 1000, '/images/placeholder-doner.jpg', 6, true, '[{"name": "ohne Zwiebeln", "price": 0}, {"name": "ohne Rotkraut", "price": 0}, {"name": "ohne Eisbergsalat", "price": 0}, {"name": "ohne Peperoni", "price": 0}, {"name": "ohne Tomaten", "price": 0}, {"name": "ohne Mais", "price": 0}, {"name": "mit Schafskäse", "price": 100}, {"name": "mit Käse", "price": 50}]', true, true, 6),
('Döner Teller', 'doener-teller', 'mit Pommes und Salat - Dönerfleisch (Kalb), Pommes, Gurken, Eisbergsalat, Mais, Tomaten, Zwiebeln, Krautsalat & Peperoni (mild)', 1200, '/images/placeholder-doner.jpg', 6, true, '[{"name": "ohne Zwiebeln", "price": 0}, {"name": "ohne Rotkraut", "price": 0}, {"name": "ohne Eisbergsalat", "price": 0}, {"name": "ohne Peperoni", "price": 0}, {"name": "ohne Tomaten", "price": 0}, {"name": "ohne Mais", "price": 0}, {"name": "mit Schafskäse", "price": 100}, {"name": "mit Käse", "price": 50}]', true, true, 7),
('Döner Box mit Pommes und Dönerfleisch', 'doener-box-pommes', 'Dönerfleisch (Kalb), Pommes', 800, '/images/placeholder-doner.jpg', 6, true, '[{"name": "ohne Zwiebeln", "price": 0}, {"name": "ohne Rotkraut", "price": 0}, {"name": "ohne Eisbergsalat", "price": 0}, {"name": "ohne Peperoni", "price": 0}, {"name": "ohne Tomaten", "price": 0}, {"name": "ohne Mais", "price": 0}, {"name": "mit Schafskäse", "price": 100}, {"name": "mit Käse", "price": 50}]', true, false, 8),
('Döner Box nur mit Fleisch', 'doener-box-fleisch', 'Dönerfleisch (Kalb)', 900, '/images/placeholder-doner.jpg', 6, true, '[{"name": "ohne Zwiebeln", "price": 0}, {"name": "ohne Rotkraut", "price": 0}, {"name": "ohne Eisbergsalat", "price": 0}, {"name": "ohne Peperoni", "price": 0}, {"name": "ohne Tomaten", "price": 0}, {"name": "ohne Mais", "price": 0}, {"name": "mit Schafskäse", "price": 100}, {"name": "mit Käse", "price": 50}]', true, false, 9),
('Sucuk Brot', 'sucuk-brot', 'Brotteig, Sucuk, Käse', 800, '/images/placeholder-doner.jpg', 6, false, null, true, false, 10);

-- =====================================================
-- PIZZA (21 Produkte) - mit Größenauswahl
-- =====================================================
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "hasVariants", variants, "isAvailable", "sortOrder") VALUES
('Pizza Margherita', 'pizza-margherita', 'mit Tomatensauce und Käse', 700, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 700}, {"name": "Ø 30cm", "price": 900}]', true, 1),
('Pizza Truthahn', 'pizza-truthahn', 'mit Truthahn-Salami', 800, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 800}, {"name": "Ø 30cm", "price": 1000}]', true, 2),
('Pizza Putenkeule', 'pizza-putenkeule', 'mit Putenschinken', 800, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 800}, {"name": "Ø 30cm", "price": 1000}]', true, 3),
('Pizza Truthahn-Salami', 'pizza-truthahn-salami', 'mit Truthahn-Salami und Putenschinken', 900, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 900}, {"name": "Ø 30cm", "price": 1100}]', true, 4),
('Pizza Funghi', 'pizza-funghi', 'mit Champignons', 850, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 850}, {"name": "Ø 30cm", "price": 1050}]', true, 5),
('Pizza Sucuk', 'pizza-sucuk', 'mit Knoblauchwurst', 900, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 900}, {"name": "Ø 30cm", "price": 1100}]', true, 6),
('Pizza Quattro Stagioni', 'pizza-quattro-stagioni', 'mit Putensalami, Pute, Artischocken, Paprika, Oliven, Champignons', 1050, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 1050}, {"name": "Ø 30cm", "price": 1250}]', true, 7),
('Pizza Milano', 'pizza-milano', 'mit Putensalami, Pute, Thunfisch, Paprika, Ei, Zwiebeln', 1050, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 1050}, {"name": "Ø 30cm", "price": 1250}]', true, 8),
('Pizza Tonno', 'pizza-tonno', 'mit Thunfisch', 900, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 900}, {"name": "Ø 30cm", "price": 1100}]', true, 9),
('Pizza Hawaii', 'pizza-hawaii', 'mit Pute und Ananas', 800, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 800}, {"name": "Ø 30cm", "price": 1000}]', true, 10),
('Pizza Amore', 'pizza-amore', 'mit Pute und Zwiebeln', 900, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 900}, {"name": "Ø 30cm", "price": 1100}]', true, 11),
('Pizza Vier Jahreszeiten', 'pizza-vier-jahreszeiten', 'mit Truthahn-Salami, Pute, Mozzarella, Pilze, Paprika', 1000, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 1000}, {"name": "Ø 30cm", "price": 1200}]', true, 12),
('Pizza Mozzarella', 'pizza-mozzarella', 'mit Mozzarella, Pute, Tomaten', 900, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 900}, {"name": "Ø 30cm", "price": 1100}]', true, 13),
('Pizza Döner', 'pizza-doener', 'mit Hackfleisch vom Drehspieß', 900, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 900}, {"name": "Ø 30cm", "price": 1100}]', true, 14),
('Pizza Calwer (scharf)', 'pizza-calwer', 'mit Pute, scharfe Paprika, Champignons', 900, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 900}, {"name": "Ø 30cm", "price": 1100}]', true, 15),
('Pizza Wunderbar', 'pizza-wunderbar', 'mit Hackfleisch vom Drehspieß, Paprika, Champignons, Zwiebeln', 1100, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 1100}, {"name": "Ø 30cm", "price": 1300}]', true, 16),
('Pizza Vegetarisch', 'pizza-vegetarisch', 'mit Peperoni, Oliven, Artischocken, Paprika, Champignons, Zwiebeln', 1100, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 1100}, {"name": "Ø 30cm", "price": 1300}]', true, 17),
('Pizza Diavolo', 'pizza-diavolo', 'mit Truthahn-Salami, Pute, Peperoni', 1000, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 1000}, {"name": "Ø 30cm", "price": 1200}]', true, 18),
('Pizza Al Capone', 'pizza-al-capone', 'mit Knoblauchwurst, Paprika, Champignons', 1000, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 1000}, {"name": "Ø 30cm", "price": 1200}]', true, 19),
('Pizza Sardegna', 'pizza-sardegna', 'mit Pute, Artischocken, Paprika, Champignons', 1000, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 1000}, {"name": "Ø 30cm", "price": 1200}]', true, 20),
('Pizza Special', 'pizza-special', 'mit Truthahn-Salami, Pute, Ei, Artischocken, Paprika, Tomaten, Knoblauch, Champignons, Zwiebeln', 1100, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 1100}, {"name": "Ø 30cm", "price": 1300}]', true, 21);

-- =====================================================
-- FALAFEL (3 Produkte) - Kategorie 4
-- =====================================================
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
('Falafel-Teller', 'falafel-teller', 'Falafel mit Pommes frites, Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und einer Sauce Ihrer Wahl', 950, '/images/placeholder-falafel.jpg', 4, true, 1),
('Falafel im Fladenbrot', 'falafel-im-fladenbrot', 'Falafel mit Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und einer Sauce Ihrer Wahl', 600, '/images/placeholder-falafel.jpg', 4, true, 2),
('Falafel im Yufka', 'falafel-im-yufka', 'Falafel im dünnen Fladenbrot mit Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und einer Sauce Ihrer Wahl', 700, '/images/placeholder-falafel.jpg', 4, true, 3);

-- =====================================================
-- TEIGGERICHTE / PIDE (5 Produkte) - Kategorie 5
-- =====================================================
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
('Pide mit Käse', 'pide-mit-kaese', 'Türkisches Fladenbrot mit Käse', 900, '/images/placeholder-pide.jpg', 5, true, 1),
('Pide mit Spinat und Käse', 'pide-mit-spinat-und-kaese', 'Türkisches Fladenbrot mit Spinat und Käse', 1100, '/images/placeholder-pide.jpg', 5, true, 2),
('Pide mit Hackfleisch', 'pide-mit-hackfleisch', 'Türkisches Fladenbrot mit Hackfleisch', 1100, '/images/placeholder-pide.jpg', 5, true, 3),
('Pide mit Dönerfleisch', 'pide-mit-doenerfleisch', 'Türkisches Fladenbrot mit Dönerfleisch', 1100, '/images/placeholder-pide.jpg', 5, true, 4),
('Lahmacun', 'lahmacun', 'Türkische Pizza mit Hackfleisch', 600, '/images/placeholder-lahmacun.jpg', 5, true, 5);

-- =====================================================
-- CALZONE (4 Produkte) - Kategorie 7
-- =====================================================
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
('Calzone Super (Ø 30cm)', 'calzone-super', 'mit Truthahnsalami, Putenschinken, Champignons und Thunfisch', 1150, '/images/placeholder-pizza.jpg', 7, true, 1),
('Vegetarische Calzone (Ø 30cm)', 'vegetarische-calzone', 'mit Artischocken, Champignons und Paprika', 1050, '/images/placeholder-pizza.jpg', 7, true, 2),
('Calzone Italia Mozzarella (Ø 30cm)', 'calzone-italia-mozzarella', 'mit Truthahnsalami, Putenschinken und Mozzarella', 1000, '/images/placeholder-pizza.jpg', 7, true, 3),
('Calzone Calwer (Ø 30cm)', 'calzone-calwer', 'mit Truthahnsalami, Putenschinken und Artischocken', 1150, '/images/placeholder-pizza.jpg', 7, true, 4);

-- =====================================================
-- POMMES (2 Produkte) - Kategorie 8
-- =====================================================
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "hasVariants", variants, "isAvailable", "sortOrder") VALUES
('Pommes frites', 'pommes-frites', 'mit Ketchup und Mayonnaise', 400, '/images/placeholder-fries.jpg', 8, true, '[{"name": "Klein", "price": 400}, {"name": "Groß", "price": 600}]', true, 1),
('Pommes frites-Salat Box', 'pommes-frites-salat-box', 'Pommes frites mit Salat', 600, '/images/placeholder-fries.jpg', 8, false, null, true, 2);

-- =====================================================
-- SALATE (3 Produkte) - Kategorie 9
-- =====================================================
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
('Salat Nizza', 'salat-nizza', 'mit Thunfisch, Eisbergsalat, Tomaten, Gurken, Zwiebeln und einem Dressing Ihrer Wahl', 700, '/images/placeholder-salad.jpg', 9, true, 1),
('Gemischter Salat', 'gemischter-salat', 'mit Rotkraut, Eisbergsalat, Tomaten, Gurken, Zwiebeln und einem Dressing Ihrer Wahl', 700, '/images/placeholder-salad.jpg', 9, true, 2),
('Hirtensalat', 'hirtensalat', 'mit Käse und Oliven, ohne grünen Salat und Zwiebeln', 800, '/images/placeholder-salad.jpg', 9, true, 3);

-- =====================================================
-- SAUCEN / DIPS (5 Produkte) - Kategorie 10
-- =====================================================
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
('Ketchup Dip', 'ketchup-dip', 'Ketchup', 50, '/images/placeholder-sauce.jpg', 10, true, 1),
('Mayonnaise Dip', 'mayonnaise-dip', 'Mayonnaise', 50, '/images/placeholder-sauce.jpg', 10, true, 2),
('Cocktailsauce Dip', 'cocktailsauce-dip', 'Cocktailsauce', 100, '/images/placeholder-sauce.jpg', 10, true, 3),
('Joghurtsauce Dip', 'joghurtsauce-dip', 'Joghurtsauce', 100, '/images/placeholder-sauce.jpg', 10, true, 4),
('Scharfe Sauce Dip', 'scharfe-sauce-dip', 'Scharfe Sauce', 100, '/images/placeholder-sauce.jpg', 10, true, 5);

-- =====================================================
-- ALKOHOLFREIE GETRÄNKE (7 Produkte) - Kategorie 11
-- =====================================================
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
('Cola 0,33l', 'cola-033', 'Coca-Cola', 250, '/images/placeholder-drink.jpg', 11, true, 1),
('Cola 1,0l', 'cola-1l', 'Coca-Cola', 400, '/images/placeholder-drink.jpg', 11, true, 2),
('Fanta 0,33l', 'fanta-033', 'Fanta Orange', 250, '/images/placeholder-drink.jpg', 11, true, 3),
('Sprite 0,33l', 'sprite-033', 'Sprite', 250, '/images/placeholder-drink.jpg', 11, true, 4),
('Ayran', 'ayran', 'Türkisches Joghurtgetränk', 200, '/images/placeholder-drink.jpg', 11, true, 5),
('Wasser 0,5l', 'wasser-05', 'Stilles oder mit Kohlensäure', 200, '/images/placeholder-drink.jpg', 11, true, 6),
('Durstlöscher 0,5l', 'durstloescher', 'Verschiedene Sorten', 200, '/images/placeholder-drink.jpg', 11, true, 7);

-- =====================================================
-- Sequence aktualisieren
-- =====================================================
SELECT setval('categories_id_seq', (SELECT MAX(id) FROM categories));
SELECT setval('products_id_seq', (SELECT MAX(id) FROM products));

-- =====================================================
-- ZUSAMMENFASSUNG:
-- 11 Kategorien
-- 4 Menüs
-- 10 Döner
-- 21 Pizzen
-- 3 Falafel
-- 5 Teiggerichte/Pide
-- 4 Calzone
-- 2 Pommes
-- 3 Salate
-- 5 Saucen
-- 7 Getränke
-- = 64 Produkte TOTAL
-- =====================================================
