-- ZUERST: Alte Daten löschen
DELETE FROM "orderItems";
DELETE FROM orders;
DELETE FROM products;
DELETE FROM categories;

-- IDs zurücksetzen
ALTER SEQUENCE categories_id_seq RESTART WITH 1;
ALTER SEQUENCE products_id_seq RESTART WITH 1;

-- Kategorien (10 Stück - Original)
INSERT INTO categories (id, name, slug, "sortOrder", "isActive") VALUES
(1, 'Menüs', 'menues', 1, true),
(2, 'Salate', 'salate', 2, true),
(3, 'Pizza', 'pizza', 3, true),
(4, 'Pide', 'pide', 4, true),
(5, 'Dönergerichte', 'doenergerichte', 5, true),
(6, 'Lahmacun', 'lahmacun', 6, true),
(7, 'Falafelgerichte', 'falafelgerichte', 7, true),
(8, 'Snacks - Beilagen', 'snacks-beilagen', 8, true),
(9, 'Saucen', 'saucen', 9, true),
(10, 'Alkoholfreie Getränke', 'getraenke', 10, true);

-- Menüs (5 Produkte)
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
('Menü 1 - Döner', 'menu-1-doener', '2 Döner, 1 große Pommes frites, 1 alkoholfreies Getränk 1,0l nach Wahl', 1950, '/images/placeholder-menu.jpg', 1, true, 1),
('Menü 2 - Pizza', 'menu-2-pizza', '2 Pizzen (Ø 30cm), 2 Beilagensalate, 2 alkoholfreie Getränke 0,33l nach Wahl', 3000, '/images/placeholder-menu.jpg', 1, true, 2),
('Kindermenü 1', 'kindermenu-1', '2 Schüler Döner, Pommes frites, 2 Durstlöscher 0,5l nach Wahl', 1500, '/images/placeholder-menu.jpg', 1, true, 3),
('Menü 3 - Pizza', 'menu-3-pizza', '1 Pizza (Ø 26cm), 1 Beilagensalat, 1 alkoholfreies Getränk 0,33l nach Wahl', 1500, '/images/placeholder-menu.jpg', 1, true, 4),
('Yufka Menü', 'yufka-menu', '2 yufka 1 Pommes 1 Getränk 1,25 l', 2400, '/images/placeholder-menu.jpg', 1, true, 5);

-- Salate (3 Produkte)
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
('Salat Nizza', 'salat-nizza', 'mit Thunfisch, Eisbergsalat, Tomaten, Gurken, Zwiebeln und einem Dressing Ihrer Wahl', 700, '/images/placeholder-salad.jpg', 2, true, 1),
('Gemischter Salat', 'gemischter-salat', 'mit Rotkraut, Eisbergsalat, Tomaten, Gurken, Zwiebeln und einem Dressing Ihrer Wahl', 700, '/images/placeholder-salad.jpg', 2, true, 2),
('Hirtensalat', 'hirtensalat', 'mit Käse und Oliven, ohne grünen Salat und Zwiebeln', 800, '/images/placeholder-salad.jpg', 2, true, 3);

-- Pizza (24 Produkte mit Varianten)
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "hasVariants", variants, "isAvailable", "sortOrder") VALUES
('Pizza Margherita', 'pizza-margherita', 'mit Tomatensauce und Käse', 800, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 800}, {"name": "Ø 30cm", "price": 1000}]', true, 1),
('Pizza Truthahn', 'pizza-truthahn', 'mit Truthahnsalami', 900, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 900}, {"name": "Ø 30cm", "price": 1100}]', true, 2),
('Pizza Putenkeule', 'pizza-putenkeule', 'mit Putenschinken', 900, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 900}, {"name": "Ø 30cm", "price": 1100}]', true, 3),
('Pizza Truthahn-Salami', 'pizza-truthahn-salami', 'mit Truthahnsalami und Putenschinken', 1000, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 1000}, {"name": "Ø 30cm", "price": 1200}]', true, 4),
('Pizza Funghi', 'pizza-funghi', 'mit Champignons', 900, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 900}, {"name": "Ø 30cm", "price": 1100}]', true, 5),
('Pizza Sucuk', 'pizza-sucuk', 'mit türkischer Knoblauchwurst', 1000, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 1000}, {"name": "Ø 30cm", "price": 1200}]', true, 6),
('Pizza Quattro Staigioni', 'pizza-quattro-staigioni', 'mit Truthahnsalami, Putenschinken, Champignons, Artischocken, Paprika und Oliven', 1050, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 1050}, {"name": "Ø 30cm", "price": 1250}]', true, 7),
('Pizza Milano', 'pizza-milano', 'mit Truthahnsalami, Putenschinken, Paprika, Zwiebeln, Thunfisch und Ei', 1050, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 1050}, {"name": "Ø 30cm", "price": 1250}]', true, 8),
('Pizza Tonno', 'pizza-tonno', 'mit Thunfisch', 900, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 900}, {"name": "Ø 30cm", "price": 1100}]', true, 9),
('Pizza Hawaii', 'pizza-hawaii', 'mit Putenschinken und Ananas', 800, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 800}, {"name": "Ø 30cm", "price": 1000}]', true, 10),
('Pizza Amore', 'pizza-amore', 'mit Putenschinken und Zwiebeln', 900, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 900}, {"name": "Ø 30cm", "price": 1100}]', true, 11),
('Pizza 4 Jahreszeiten', 'pizza-4-jahreszeiten', 'mit Truthahnsalami, Putenschinken, Champignons, Paprika und Mozzarella', 1000, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 1000}, {"name": "Ø 30cm", "price": 1200}]', true, 12),
('Pizza Mozzarella', 'pizza-mozzarella', 'mit Putenschinken, Mozzarella und Zwiebeln', 900, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 900}, {"name": "Ø 30cm", "price": 1100}]', true, 13),
('Pizza Döner', 'pizza-doener', 'mit Dönerfleisch', 900, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 900}, {"name": "Ø 30cm", "price": 1100}]', true, 14),
('Pizza Calwer (scharf)', 'pizza-calwer', 'mit Putenschinken, Champignons und Paprika', 900, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 900}, {"name": "Ø 30cm", "price": 1100}]', true, 15),
('Pizza Wunderbar', 'pizza-wunderbar', 'mit Dönerfleisch, Champignons, Paprika und Zwiebeln', 1100, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 1100}, {"name": "Ø 30cm", "price": 1300}]', true, 16),
('Vegetarische Pizza', 'vegetarische-pizza', 'mit Champignons, Paprika, Oliven, Artischocken, Zwiebeln und Peperoni', 1100, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 1100}, {"name": "Ø 30cm", "price": 1300}]', true, 17),
('Pizza al Capone', 'pizza-al-capone', 'mit türkischer Knoblauchwurst, Paprika und Champignons', 1000, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 1000}, {"name": "Ø 30cm", "price": 1200}]', true, 18),
('Pizza Sardegna', 'pizza-sardegna', 'mit Putenschinken, Champignons, Paprika und Artischocken', 1000, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 1000}, {"name": "Ø 30cm", "price": 1200}]', true, 19),
('Pizza Special', 'pizza-special', 'mit Truthahnsalami, Putenschinken, Knoblauch, Zwiebeln, Ei und Tomaten', 1100, '/images/placeholder-pizza.jpg', 3, true, '[{"name": "Ø 26cm", "price": 1100}, {"name": "Ø 30cm", "price": 1300}]', true, 20),
('Calzone Super (Ø 30cm)', 'calzone-super', 'mit Truthahnsalami, Putenschinken, Champignons und Thunfisch', 1150, '/images/placeholder-pizza.jpg', 3, false, null, true, 21),
('Vegetarische Calzone (Ø 30cm)', 'vegetarische-calzone', 'mit Artischocken, Champignons und Paprika', 1050, '/images/placeholder-pizza.jpg', 3, false, null, true, 22),
('Calzone Italia Mozzarella (Ø 30cm)', 'calzone-italia-mozzarella', 'mit Truthahnsalami, Putenschinken und Mozzarella', 1000, '/images/placeholder-pizza.jpg', 3, false, null, true, 23),
('Calzone Calwer (Ø 30cm)', 'calzone-calwer', 'mit Truthahnsalami, Putenschinken und Artischocken', 1150, '/images/placeholder-pizza.jpg', 3, false, null, true, 24);

-- Pide (5 Produkte)
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
('Pide mit Käse', 'pide-mit-kaese', 'Türkisches Fladenbrot mit Käse', 900, '/images/placeholder-pide.jpg', 4, true, 1),
('Pide mit Spinat und Käse', 'pide-mit-spinat-und-kaese', 'Türkisches Fladenbrot mit Spinat und Käse', 1100, '/images/placeholder-pide.jpg', 4, true, 2),
('Pide mit Hackfleisch', 'pide-mit-hackfleisch', 'Türkisches Fladenbrot mit Hackfleisch', 1100, '/images/placeholder-pide.jpg', 4, true, 3),
('Pide mit Dönerfleisch', 'pide-mit-doenerfleisch', 'Türkisches Fladenbrot mit Dönerfleisch', 1100, '/images/placeholder-pide.jpg', 4, true, 4),
('Pide mit Sucuk', 'pide-mit-sucuk', 'Türkisches Fladenbrot mit türkischer Knoblauchwurst', 1100, '/images/placeholder-pide.jpg', 4, true, 5);

-- Dönergerichte (10 Produkte)
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "hasVariants", variants, "isAvailable", "isFeatured", "sortOrder") VALUES
('Schüler Döner', 'schueler-doener', 'Kleine Portion Döner mit Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und einer Sauce Ihrer Wahl', 700, '/images/placeholder-doner.jpg', 5, true, '[{"name": "Zwiebeln", "price": 0}, {"name": "Kraut", "price": 0}, {"name": "Salat", "price": 0}, {"name": "Mais", "price": 0}, {"name": "Käse", "price": 50}, {"name": "Peperoni", "price": 0}]', true, false, 1),
('Döner', 'doener', 'mit Dönerfleisch, Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und einer Sauce Ihrer Wahl', 900, '/images/placeholder-doner.jpg', 5, true, '[{"name": "Zwiebeln", "price": 0}, {"name": "Kraut", "price": 0}, {"name": "Salat", "price": 0}, {"name": "Mais", "price": 0}, {"name": "Käse", "price": 50}, {"name": "Peperoni", "price": 0}]', true, true, 2),
('Vegetarischer Döner', 'vegetarischer-doener', 'mit Käse, Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und einer Sauce Ihrer Wahl', 700, '/images/placeholder-doner.jpg', 5, true, '[{"name": "Zwiebeln", "price": 0}, {"name": "Kraut", "price": 0}, {"name": "Salat", "price": 0}, {"name": "Mais", "price": 0}, {"name": "Käse", "price": 50}, {"name": "Peperoni", "price": 0}]', true, false, 3),
('Vegetarischer Yufka', 'vegetarischer-yufka', 'Dünnes Fladenbrot mit Käse, Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und einer Sauce Ihrer Wahl', 800, '/images/placeholder-doner.jpg', 5, true, '[{"name": "Zwiebeln", "price": 0}, {"name": "Kraut", "price": 0}, {"name": "Salat", "price": 0}, {"name": "Mais", "price": 0}, {"name": "Käse", "price": 50}, {"name": "Peperoni", "price": 0}]', true, false, 4),
('Yufka Döner', 'yufka-doener', 'Dünnes Fladenbrot mit Dönerfleisch, Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und einer Sauce Ihrer Wahl', 1000, '/images/placeholder-doner.jpg', 5, true, '[{"name": "Zwiebeln", "price": 0}, {"name": "Kraut", "price": 0}, {"name": "Salat", "price": 0}, {"name": "Mais", "price": 0}, {"name": "Käse", "price": 50}, {"name": "Peperoni", "price": 0}]', true, true, 5),
('Jumbo Döner', 'jumbo-doener', 'Extra große Portion Döner mit Dönerfleisch, Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und einer Sauce Ihrer Wahl', 1100, '/images/placeholder-doner.jpg', 5, true, '[{"name": "Zwiebeln", "price": 0}, {"name": "Kraut", "price": 0}, {"name": "Salat", "price": 0}, {"name": "Mais", "price": 0}, {"name": "Käse", "price": 50}, {"name": "Peperoni", "price": 0}]', true, false, 6),
('Döner-Box mit Pommes frites', 'doener-box-mit-pommes-frites', 'Döner ohne Salat mit Pommes frites', 800, '/images/placeholder-doner.jpg', 5, true, '[{"name": "Zwiebeln", "price": 0}, {"name": "Kraut", "price": 0}, {"name": "Salat", "price": 0}, {"name": "Mais", "price": 0}, {"name": "Käse", "price": 50}, {"name": "Peperoni", "price": 0}]', true, false, 7),
('Döner-Box', 'doener-box', 'Döner ohne Salat', 900, '/images/placeholder-doner.jpg', 5, true, '[{"name": "Zwiebeln", "price": 0}, {"name": "Kraut", "price": 0}, {"name": "Salat", "price": 0}, {"name": "Mais", "price": 0}, {"name": "Käse", "price": 50}, {"name": "Peperoni", "price": 0}]', true, false, 8),
('Sucuk Brot', 'sucuk-brot', 'mit Pizzakäse und türkischer Knoblauchwurst', 800, '/images/placeholder-doner.jpg', 5, false, null, true, false, 9),
('Döner-Teller', 'doener-teller', 'Dönerfleisch mit Pommes frites, Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und einer Sauce Ihrer Wahl', 950, '/images/placeholder-doner.jpg', 5, true, '[{"name": "Zwiebeln", "price": 0}, {"name": "Kraut", "price": 0}, {"name": "Salat", "price": 0}, {"name": "Mais", "price": 0}, {"name": "Käse", "price": 50}, {"name": "Peperoni", "price": 0}]', true, true, 10);

-- Lahmacun (4 Produkte)
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
('Lahmacun Klassisch', 'lahmacun-klassisch', 'Türkische Pizza ohne Salat', 600, '/images/placeholder-lahmacun.jpg', 6, true, 1),
('Lahmacun mit Salat', 'lahmacun-mit-salat', 'Türkische Pizza mit Dönerfleisch, Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und einer Sauce Ihrer Wahl', 800, '/images/placeholder-lahmacun.jpg', 6, true, 2),
('Lahmacun mit Dönerfleisch', 'lahmacun-mit-doenerfleisch', 'Türkische Pizza mit Dönerfleisch, Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und einer Sauce Ihrer Wahl', 1000, '/images/placeholder-lahmacun.jpg', 6, true, 3),
('Lahmacun mit Käse und Dönerfleisch', 'lahmacun-mit-kaese-und-doenerfleisch', 'Türkische Pizza mit Käse und Dönerfleisch, Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und einer Sauce Ihrer Wahl', 1100, '/images/placeholder-lahmacun.jpg', 6, true, 4);

-- Falafelgerichte (3 Produkte)
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
('Falafel-Teller', 'falafel-teller', 'Falafel mit Pommes frites, Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und einer Sauce Ihrer Wahl', 950, '/images/placeholder-falafel.jpg', 7, true, 1),
('Falafel im Fladenbrot', 'falafel-im-fladenbrot', 'Falafel mit Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und einer Sauce Ihrer Wahl', 600, '/images/placeholder-falafel.jpg', 7, true, 2),
('Falafel im Yufka', 'falafel-im-yufka', 'Falafel im dünnen Fladenbrot mit Eisbergsalat, Tomaten, Gurken, Zwiebeln, Rotkraut, Mais und einer Sauce Ihrer Wahl', 700, '/images/placeholder-falafel.jpg', 7, true, 3);

-- Snacks - Beilagen (2 Produkte)
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "hasVariants", variants, "isAvailable", "sortOrder") VALUES
('Pommes frites', 'pommes-frites', 'mit Ketchup und Mayonaise', 400, '/images/placeholder-fries.jpg', 8, true, '[{"name": "Klein", "price": 400}, {"name": "Groß", "price": 600}]', true, 1),
('Pommes frites-Salat Box', 'pommes-frites-salat-box', 'Pommes frites mit Salat', 600, '/images/placeholder-fries.jpg', 8, false, null, true, 2);

-- Saucen (5 Produkte)
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
('Ketchup', 'ketchup', 'Tomatenketchup', 50, '/images/placeholder-sauce.jpg', 9, true, 1),
('Mayonnaise', 'mayonnaise', 'Cremige Mayonnaise', 50, '/images/placeholder-sauce.jpg', 9, true, 2),
('Cocktailsauce scharf', 'cocktailsauce-scharf', 'Scharfe Cocktailsauce', 100, '/images/placeholder-sauce.jpg', 9, true, 3),
('Joghurtsauce', 'joghurtsauce', 'Frische Joghurtsauce', 100, '/images/placeholder-sauce.jpg', 9, true, 4),
('Cocktail Sauce ohne scharf', 'cocktail-sauce-ohne-scharf', 'Milde Cocktailsauce', 100, '/images/placeholder-sauce.jpg', 9, true, 5);

-- Alkoholfreie Getränke (7 Produkte)
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "isAvailable", "sortOrder") VALUES
('Cola 0,33l', 'cola-033', 'Coca-Cola', 250, '/images/placeholder-drink.jpg', 10, true, 1),
('Cola 1,0l', 'cola-1l', 'Coca-Cola', 400, '/images/placeholder-drink.jpg', 10, true, 2),
('Fanta 0,33l', 'fanta-033', 'Fanta Orange', 250, '/images/placeholder-drink.jpg', 10, true, 3),
('Sprite 0,33l', 'sprite-033', 'Sprite', 250, '/images/placeholder-drink.jpg', 10, true, 4),
('Ayran', 'ayran', 'Türkisches Joghurtgetränk', 200, '/images/placeholder-drink.jpg', 10, true, 5),
('Wasser 0,5l', 'wasser-05', 'Stilles oder mit Kohlensäure', 200, '/images/placeholder-drink.jpg', 10, true, 6),
('Durstlöscher 0,5l', 'durstloescher', 'Verschiedene Sorten', 200, '/images/placeholder-drink.jpg', 10, true, 7);

-- Sequence nach dem Insert aktualisieren
SELECT setval('categories_id_seq', (SELECT MAX(id) FROM categories));
SELECT setval('products_id_seq', (SELECT MAX(id) FROM products));
