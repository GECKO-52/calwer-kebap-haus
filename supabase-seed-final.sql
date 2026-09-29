-- =====================================================
-- CALWER KEBAP – Komplettes Datenbank-Setup
-- Im Supabase SQL Editor ausführen (einmal)
-- =====================================================

-- 1. Alle Daten sauber löschen (Reihenfolge beachten!)
TRUNCATE TABLE "orderItems" RESTART IDENTITY CASCADE;
TRUNCATE TABLE orders RESTART IDENTITY CASCADE;
TRUNCATE TABLE products RESTART IDENTITY CASCADE;
TRUNCATE TABLE categories RESTART IDENTITY CASCADE;

-- =====================================================
-- 2. KATEGORIEN
-- =====================================================
INSERT INTO categories (id, name, slug, "sortOrder", "isActive") VALUES
(1,  'Menüs',                  'menues',       1,  true),
(2,  'Best of the Month',      'best-of-month', 2, true),
(3,  'Pizza',                  'pizza',         3, true),
(4,  'Falafel',                'falafel',       4, true),
(5,  'Teiggerichte',           'teiggerichte',  5, true),
(6,  'Döner',                  'doener',        6, true),
(7,  'Calzone',                'calzone',       7, true),
(8,  'Pommes',                 'pommes',        8, true),
(9,  'Salate',                 'salate',        9, true),
(10, 'Saucen / Dips',          'saucen',       10, true),
(11, 'Alkoholfreie Getränke',  'getraenke',    11, true);

-- Sequenz auf nächste freie ID setzen
SELECT setval('categories_id_seq', 11);

-- =====================================================
-- 3. MENÜS
-- =====================================================
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
('Menü 1 - Döner',  'menue-1-doener', '2x Döner + 1x große Pommes + 1x alkoholfreies Getränk (1,25l) nach Wahl', 1950, '/images/menue-1-doener.jpg', 1, true, 1),
('Menü 2 - Pizza',  'menue-2-pizza',  '2x Pizza (30cm) + 2 Beilagensalate + 2x alkoholfreie Getränke (0,33l) nach Wahl', 3000, '/images/menu-2.jpg', 1, true, 2),
('Menü 3 - Pizza',  'menue-3-pizza',  '1x Pizza (26cm) + 1x Beilagensalat + 1x alkoholfreies Getränk (0,33l) nach Wahl', 1500, '/images/menu-3.jpg', 1, true, 3),
('Kindermenü 1',    'kindermenue-1',  '2x Schüler Döner + 1x Pommes frites + 2x Durstlöscher (0,5l) nach Wahl', 1500, '/images/kids-menu-1.jpg', 1, true, 4);

-- =====================================================
-- 4. DÖNER
-- =====================================================
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "hasVariants", variants, "isAvailable", "isFeatured", "sortOrder") VALUES
('Jumbo Döner',           'jumbo-doener',     'Brotteig, Dönerfleisch (Kalb), Gurken, Eisbergsalat, Mais, Tomaten, Zwiebeln, Krautsalat & Peperoni', 1100, '/images/jumbo-doener.jpg', 6, true, '[{"name":"ohne Zwiebeln","price":0},{"name":"ohne Rotkraut","price":0},{"name":"ohne Eisbergsalat","price":0},{"name":"ohne Peperoni","price":0},{"name":"ohne Tomaten","price":0},{"name":"ohne Mais","price":0},{"name":"mit Schafskäse","price":100},{"name":"mit Käse","price":50}]', true, true, 1),
('Schüler Döner',         'schueler-doener',  'Brotteig, Dönerfleisch (Kalb), Gurken, Eisbergsalat, Tomaten, Mais, Zwiebeln, Krautsalat & Peperoni', 700, '/images/schueler-doener.jpg', 6, true, '[{"name":"ohne Zwiebeln","price":0},{"name":"ohne Rotkraut","price":0},{"name":"ohne Eisbergsalat","price":0},{"name":"ohne Peperoni","price":0},{"name":"ohne Tomaten","price":0},{"name":"ohne Mais","price":0},{"name":"mit Käse","price":50}]', true, false, 2),
('Döner',                 'doener',           'Brotteig, Dönerfleisch (Kalb), Gurken, Eisbergsalat, Tomaten, Mais, Zwiebeln, Krautsalat & Peperoni', 900, '/images/doener-kebap-premium.jpg', 6, true, '[{"name":"ohne Zwiebeln","price":0},{"name":"ohne Rotkraut","price":0},{"name":"ohne Eisbergsalat","price":0},{"name":"ohne Peperoni","price":0},{"name":"ohne Tomaten","price":0},{"name":"ohne Mais","price":0},{"name":"mit Schafskäse","price":100},{"name":"mit Käse","price":50}]', true, true, 3),
('Döner vegetarisch',     'doener-vegetarisch','Brotteig, Käse, Gurken, Eisbergsalat, Tomaten, Mais, Zwiebeln, Krautsalat & Peperoni', 700, '/images/doener-vegetarisch.jpg', 6, true, '[{"name":"ohne Zwiebeln","price":0},{"name":"ohne Rotkraut","price":0},{"name":"ohne Eisbergsalat","price":0},{"name":"ohne Peperoni","price":0},{"name":"ohne Tomaten","price":0},{"name":"ohne Mais","price":0},{"name":"mit Käse","price":50}]', true, false, 4),
('Yufka vegetarisch',     'yufka-vegetarisch','Yufka Brot, Gurken, Eisbergsalat, Tomaten, Mais, Zwiebeln', 800, '/images/yufka-vegetarisch.jpg', 6, true, '[{"name":"ohne Zwiebeln","price":0},{"name":"ohne Rotkraut","price":0},{"name":"ohne Eisbergsalat","price":0},{"name":"ohne Peperoni","price":0},{"name":"ohne Tomaten","price":0},{"name":"ohne Mais","price":0},{"name":"mit Käse","price":50}]', true, false, 5),
('Yufka Döner',           'yufka-doener',     'Yufka Brot, Dönerfleisch (Kalb), Gurken, Eisbergsalat, Mais, Tomaten, Zwiebeln, Krautsalat & Peperoni', 1000, '/images/yufka-doener.jpg', 6, true, '[{"name":"ohne Zwiebeln","price":0},{"name":"ohne Rotkraut","price":0},{"name":"ohne Eisbergsalat","price":0},{"name":"ohne Peperoni","price":0},{"name":"ohne Tomaten","price":0},{"name":"ohne Mais","price":0},{"name":"mit Schafskäse","price":100},{"name":"mit Käse","price":50}]', true, true, 6),
('Döner Teller',          'doener-teller',    'Dönerfleisch (Kalb), Pommes, Gurken, Eisbergsalat, Mais, Tomaten, Zwiebeln, Krautsalat & Peperoni', 1200, '/images/doener-teller.jpg', 6, true, '[{"name":"ohne Zwiebeln","price":0},{"name":"ohne Rotkraut","price":0},{"name":"ohne Eisbergsalat","price":0},{"name":"ohne Peperoni","price":0},{"name":"ohne Tomaten","price":0},{"name":"ohne Mais","price":0},{"name":"mit Schafskäse","price":100},{"name":"mit Käse","price":50}]', true, true, 7),
('Döner Box mit Pommes',  'doener-box-pommes','Dönerfleisch (Kalb), Pommes', 800, '/images/doener-box-pommes.jpg', 6, true, '[{"name":"mit Schafskäse","price":100},{"name":"mit Käse","price":50}]', true, false, 8),
('Döner Box nur Fleisch', 'doener-box-fleisch','Dönerfleisch (Kalb)', 900, '/images/doener-box-fleisch.jpg', 6, true, '[{"name":"mit Schafskäse","price":100},{"name":"mit Käse","price":50}]', true, false, 9),
('Sucuk Brot',            'sucuk-brot',       'Brotteig, Sucuk, Käse', 800, '/images/sucuk-im-brot.jpg', 6, false, null, true, false, 10);

-- =====================================================
-- 5. PIZZA
-- =====================================================
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "hasVariants", variants, "isAvailable", "sortOrder") VALUES
('Pizza Margherita',        'pizza-margherita',       'mit Tomatensauce und Käse', 700,  '/images/pizza-margherita.jpg',       3, true, '[{"name":"Ø 26cm","price":700},{"name":"Ø 30cm","price":900}]', true, 1),
('Pizza Truthahn',          'pizza-truthahn',         'mit Truthahn-Salami', 800,         '/images/pizza-truthahn.jpg',          3, true, '[{"name":"Ø 26cm","price":800},{"name":"Ø 30cm","price":1000}]', true, 2),
('Pizza Putenkeule',        'pizza-putenkeule',       'mit Putenschinken', 800,            '/images/pizza-putenkeule.jpg',        3, true, '[{"name":"Ø 26cm","price":800},{"name":"Ø 30cm","price":1000}]', true, 3),
('Pizza Truthahn-Salami',   'pizza-truthahn-salami',  'mit Truthahn-Salami und Putenschinken', 900, '/images/pizza-truthahn-salami.jpg', 3, true, '[{"name":"Ø 26cm","price":900},{"name":"Ø 30cm","price":1100}]', true, 4),
('Pizza Funghi',            'pizza-funghi',           'mit Champignons', 850,              '/images/pizza-funghi.jpg',            3, true, '[{"name":"Ø 26cm","price":850},{"name":"Ø 30cm","price":1050}]', true, 5),
('Pizza Sucuk',             'pizza-sucuk',            'mit Knoblauchwurst', 900,            '/images/pizza-sucuk.jpg',             3, true, '[{"name":"Ø 26cm","price":900},{"name":"Ø 30cm","price":1100}]', true, 6),
('Pizza Quattro Stagioni',  'pizza-quattro-stagioni', 'mit Putensalami, Pute, Artischocken, Paprika, Oliven, Champignons', 1050, '/images/pizza-quattro-stagioni.jpg', 3, true, '[{"name":"Ø 26cm","price":1050},{"name":"Ø 30cm","price":1250}]', true, 7),
('Pizza Milano',            'pizza-milano',           'mit Putensalami, Pute, Thunfisch, Paprika, Ei, Zwiebeln', 1050, '/images/pizza-milano.jpg', 3, true, '[{"name":"Ø 26cm","price":1050},{"name":"Ø 30cm","price":1250}]', true, 8),
('Pizza Tonno',             'pizza-tonno',            'mit Thunfisch', 900,                '/images/pizza-tonno.jpg',             3, true, '[{"name":"Ø 26cm","price":900},{"name":"Ø 30cm","price":1100}]', true, 9),
('Pizza Hawaii',            'pizza-hawaii',           'mit Pute und Ananas', 800,          '/images/pizza-hawaii.jpg',            3, true, '[{"name":"Ø 26cm","price":800},{"name":"Ø 30cm","price":1000}]', true, 10),
('Pizza Amore',             'pizza-amore',            'mit Pute und Zwiebeln', 900,         '/images/pizza-amore.jpg',             3, true, '[{"name":"Ø 26cm","price":900},{"name":"Ø 30cm","price":1100}]', true, 11),
('Pizza Vier Jahreszeiten', 'pizza-vier-jahreszeiten','mit Truthahn-Salami, Pute, Mozzarella, Pilze, Paprika', 1000, '/images/pizza-4-jahreszeiten.jpg', 3, true, '[{"name":"Ø 26cm","price":1000},{"name":"Ø 30cm","price":1200}]', true, 12),
('Pizza Mozzarella',        'pizza-mozzarella',       'mit Mozzarella, Pute, Tomaten', 900, '/images/pizza-mozzarella.jpg',       3, true, '[{"name":"Ø 26cm","price":900},{"name":"Ø 30cm","price":1100}]', true, 13),
('Pizza Döner',             'pizza-doener',           'mit Hackfleisch vom Drehspieß', 900, '/images/pizza-doener.jpg',            3, true, '[{"name":"Ø 26cm","price":900},{"name":"Ø 30cm","price":1100}]', true, 14),
('Pizza Calwer (scharf)',   'pizza-calwer',           'mit Pute, scharfe Paprika, Champignons', 900, '/images/pizza-calwer.jpg',   3, true, '[{"name":"Ø 26cm","price":900},{"name":"Ø 30cm","price":1100}]', true, 15),
('Pizza Wunderbar',         'pizza-wunderbar',        'mit Hackfleisch vom Drehspieß, Paprika, Champignons, Zwiebeln', 1100, '/images/pizza-wunderbar.jpg', 3, true, '[{"name":"Ø 26cm","price":1100},{"name":"Ø 30cm","price":1300}]', true, 16),
('Pizza Vegetarisch',       'pizza-vegetarisch',      'mit Peperoni, Oliven, Artischocken, Paprika, Champignons, Zwiebeln', 1100, '/images/pizza-vegetarisch.jpg', 3, true, '[{"name":"Ø 26cm","price":1100},{"name":"Ø 30cm","price":1300}]', true, 17),
('Pizza Diavolo',           'pizza-diavolo',          'mit Truthahn-Salami, Pute, Peperoni', 1000, '/images/pizza-diavolo.jpg',   3, true, '[{"name":"Ø 26cm","price":1000},{"name":"Ø 30cm","price":1200}]', true, 18),
('Pizza Al Capone',         'pizza-al-capone',        'mit Knoblauchwurst, Paprika, Champignons', 1000, '/images/pizza-al-capone.jpg', 3, true, '[{"name":"Ø 26cm","price":1000},{"name":"Ø 30cm","price":1200}]', true, 19),
('Pizza Sardegna',          'pizza-sardegna',         'mit Pute, Artischocken, Paprika, Champignons', 1000, '/images/pizza-sardegna.jpg', 3, true, '[{"name":"Ø 26cm","price":1000},{"name":"Ø 30cm","price":1200}]', true, 20),
('Pizza Special',           'pizza-special',          'mit Truthahn-Salami, Pute, Ei, Artischocken, Paprika, Tomaten, Knoblauch, Champignons, Zwiebeln', 1100, '/images/pizza-special.jpg', 3, true, '[{"name":"Ø 26cm","price":1100},{"name":"Ø 30cm","price":1300}]', true, 21);

-- =====================================================
-- 6. FALAFEL
-- =====================================================
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "hasVariants", variants, "isAvailable", "sortOrder") VALUES
('Falafel-Teller',        'falafel-teller',       'Falafel mit Pommes frites, Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und Sauce nach Wahl', 950, '/images/falafel-teller.jpg',    4, true, '[{"name":"ohne Zwiebeln","price":0},{"name":"ohne Rotkraut","price":0},{"name":"ohne Eisbergsalat","price":0},{"name":"ohne Tomaten","price":0},{"name":"ohne Mais","price":0},{"name":"Joghurtsauce","price":0},{"name":"Ketchup","price":0},{"name":"Cocktailsauce","price":0},{"name":"scharfe Sauce","price":0}]', true, 1),
('Falafel im Fladenbrot', 'falafel-im-fladenbrot','Falafel mit Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und Sauce nach Wahl',                 600, '/images/falafel-fladenbrot.jpg', 4, true, '[{"name":"ohne Zwiebeln","price":0},{"name":"ohne Rotkraut","price":0},{"name":"ohne Eisbergsalat","price":0},{"name":"ohne Tomaten","price":0},{"name":"ohne Mais","price":0},{"name":"Joghurtsauce","price":0},{"name":"Ketchup","price":0},{"name":"Cocktailsauce","price":0},{"name":"scharfe Sauce","price":0}]', true, 2),
('Falafel im Yufka',      'falafel-im-yufka',     'Falafel im dünnen Fladenbrot mit Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und Sauce nach Wahl', 700, '/images/falafel-yufka.jpg', 4, true, '[{"name":"ohne Zwiebeln","price":0},{"name":"ohne Rotkraut","price":0},{"name":"ohne Eisbergsalat","price":0},{"name":"ohne Tomaten","price":0},{"name":"ohne Mais","price":0},{"name":"Joghurtsauce","price":0},{"name":"Ketchup","price":0},{"name":"Cocktailsauce","price":0},{"name":"scharfe Sauce","price":0}]', true, 3);

-- =====================================================
-- 7. TEIGGERICHTE (Pide & Lahmacun)
-- =====================================================
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
('Pide mit Käse',              'pide-mit-kaese',              'Türkisches Fladenbrot mit Käse', 900, '/images/pide-kaese.jpg',        5, true, 1),
('Pide mit Spinat und Käse',   'pide-mit-spinat-und-kaese',   'Türkisches Fladenbrot mit Spinat und Käse', 1100, '/images/pide-spinat-kaese.jpg', 5, true, 2),
('Pide mit Hackfleisch',       'pide-mit-hackfleisch',        'Türkisches Fladenbrot mit Hackfleisch', 1100, '/images/pide-hackfleisch.jpg',  5, true, 3),
('Pide mit Dönerfleisch',      'pide-mit-doenerfleisch',      'Türkisches Fladenbrot mit Dönerfleisch', 1100, '/images/pide-doenerfleisch.jpg', 5, true, 4),
('Lahmacun',                   'lahmacun',                    'Türkische Pizza mit Hackfleisch', 600, '/images/lahmacun-klassisch.jpg', 5, true, 5);

-- =====================================================
-- 8. CALZONE
-- =====================================================
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
('Calzone Super (Ø 30cm)',           'calzone-super',              'mit Truthahnsalami, Putenschinken, Champignons, Thunfisch', 1150, '/images/calzone-super.jpg',              7, true, 1),
('Vegetarische Calzone (Ø 30cm)',    'vegetarische-calzone',       'mit Artischocken, Champignons, Paprika', 1050, '/images/vegetarische-calzone.jpg',       7, true, 2),
('Calzone Italia Mozzarella (Ø 30cm)','calzone-italia-mozzarella', 'mit Truthahnsalami, Putenschinken, Mozzarella', 1000, '/images/calzone-italia-mozzarella.jpg',  7, true, 3),
('Calzone Calwer (Ø 30cm)',          'calzone-calwer',             'mit Truthahnsalami, Putenschinken, Artischocken', 1150, '/images/calzone-calwer.jpg',             7, true, 4);

-- =====================================================
-- 9. POMMES
-- =====================================================
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
('Pommes frites Klein', 'pommes-frites',           'Pommes frites, klein', 400, '/images/pommes-frites.jpg', 8, true, 1),
('Pommes frites Groß',  'pommes-frites-salat-box', 'Pommes frites, groß',  600, '/images/pommes-frites.jpg', 8, true, 2);

-- =====================================================
-- 10. SALATE
-- =====================================================
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
('Salat Nizza',     'salat-nizza',     'Gemischter Salat mit Thunfisch', 700, '/images/gemischter-salat.jpg', 9, true, 1),
('Gemischter Salat','gemischter-salat','Frischer gemischter Salat',      700, '/images/gemischter-salat.jpg', 9, true, 2),
('Hirtensalat',     'hirtensalat',     'Salat mit Schafskäse und Oliven', 800, '/images/gemischter-salat.jpg', 9, true, 3);

-- =====================================================
-- 11. SAUCEN / DIPS
-- =====================================================
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
('Ketchup',         'ketchup-dip',          'Ketchup Dip', 50,  '/images/pommes-frites.jpg', 10, true, 1),
('Mayonnaise',      'mayonnaise-dip',        'Mayonnaise Dip', 50, '/images/pommes-frites.jpg', 10, true, 2),
('Cocktailsauce',   'cocktailsauce-dip',     'Cocktailsauce Dip', 100, '/images/pommes-frites.jpg', 10, true, 3),
('Joghurtsauce',    'joghurtsauce-dip',      'Joghurtsauce Dip', 100, '/images/pommes-frites.jpg', 10, true, 4),
('Scharfe Sauce',   'scharfe-sauce-dip',     'Scharfe Sauce Dip', 100, '/images/pommes-frites.jpg', 10, true, 5);

-- =====================================================
-- 12. ALKOHOLFREIE GETRÄNKE
-- Hinweis: Preise OHNE Pfand | Allergene siehe Verpackung
-- =====================================================
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
-- Kleine Dosen / Flaschen 0,3l (je 2,50 €)
('Cola 0,3l',                 'cola-033',         'Coca-Cola 0,3l Dose – Preis ohne Pfand',                          250, '/images/cola-dose-033.jpg',  11, true,  1),
('Cola Light 0,3l',           'cola-light-033',   'Coca-Cola Light 0,3l Dose – Preis ohne Pfand',                    250, '/images/cola-dose-033.jpg',  11, true,  2),
('Sprite 0,3l',               'sprite-033',       'Sprite 0,3l Dose – Preis ohne Pfand',                             250, '/images/sprite-dose.jpg',    11, true,  3),
('Mezzo Mix 0,3l',            'mezzo-mix-033',    'Mezzo Mix 0,3l Dose – Preis ohne Pfand',                          250, '/images/cola-dose-033.jpg',  11, true,  4),
('Fanta Exotic Mango 0,3l',   'fanta-033',        'Fanta Exotic Mango 0,3l Dose – Preis ohne Pfand',                 250, '/images/fanta-dose-033.jpg', 11, true,  5),
-- Sonstige kleine Getränke
('Ayran 0,25l',               'ayran',            'Ayran 0,25l – Preis ohne Pfand',                                  150, '/images/ayran.jpg',          11, true,  6),
('Mineralwasser 0,5l',        'mineralwasser-05', 'Stilles Mineralwasser 0,5l – Preis ohne Pfand',                   250, '/images/wasser-05l.jpg',     11, true,  7),
('Uludag 0,5l',               'uludag-05',        'Uludag Mineralwasser 0,5l – Preis ohne Pfand',                    250, '/images/wasser-05l.jpg',     11, true,  8),
('Tetrapak 0,3l',             'tetrapak-03',      'Tetrapak 0,3l – Zitrone, Pfirsich oder Multivitamin – Preis ohne Pfand', 250, '/images/getraenk-125l.jpg', 11, true, 9),
('Red Bull 0,25l',            'red-bull-025',     'Red Bull Energy Drink 0,25l – Preis ohne Pfand',                  250, '/images/cola-dose-033.jpg',  11, true, 10),
('Apfelschorle 0,5l',         'apfelschorle-05',  'Apfelschorle 0,5l – Preis ohne Pfand',                            250, '/images/wasser-05l.jpg',     11, true, 11),
-- Große Getränke 1,0l (je 3,50 €)
('Cola 1,0l',                 'cola-1l',          'Coca-Cola 1,0l – Preis ohne Pfand',                               350, '/images/getraenk-1l.jpg',    11, true, 12),
('Cola Zero 1,0l',            'cola-zero-1l',     'Coca-Cola Zero 1,0l – Preis ohne Pfand',                          350, '/images/getraenk-1l.jpg',    11, true, 13),
('Mezzo Mix 1,0l',            'mezzo-mix-1l',     'Mezzo Mix 1,0l – Preis ohne Pfand',                               350, '/images/getraenk-1l.jpg',    11, true, 14),
('Sprite 1,0l',               'sprite-1l',        'Sprite 1,0l – Preis ohne Pfand',                                  350, '/images/getraenk-1l.jpg',    11, true, 15);

-- =====================================================
-- FERTIG – Kontrolle
-- =====================================================
SELECT 
  c.name AS kategorie,
  COUNT(p.id) AS anzahl_produkte
FROM categories c
LEFT JOIN products p ON p."categoryId" = c.id
GROUP BY c.id, c.name
ORDER BY c."sortOrder";
