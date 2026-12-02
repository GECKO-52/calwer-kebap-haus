-- =====================================================
-- Döner Saucen-Extras hinzufügen (categoryId = 6)
-- Neu: Joghurtsauce, Cocktailsauce, scharfe Sauce, Ketchup, Mayonnaise
-- =====================================================

-- Jumbo Döner
UPDATE products SET variants = '[{"name":"ohne Zwiebeln","price":0},{"name":"ohne Rotkraut","price":0},{"name":"ohne Eisbergsalat","price":0},{"name":"ohne Peperoni","price":0},{"name":"ohne Tomaten","price":0},{"name":"ohne Mais","price":0},{"name":"mit Schafskäse","price":100},{"name":"mit Käse","price":50},{"name":"Joghurtsauce","price":0},{"name":"Cocktailsauce","price":0},{"name":"scharfe Sauce","price":0},{"name":"Ketchup","price":0},{"name":"Mayonnaise","price":0}]'
WHERE slug = 'jumbo-doener';

-- Döner
UPDATE products SET variants = '[{"name":"ohne Zwiebeln","price":0},{"name":"ohne Rotkraut","price":0},{"name":"ohne Eisbergsalat","price":0},{"name":"ohne Peperoni","price":0},{"name":"ohne Tomaten","price":0},{"name":"ohne Mais","price":0},{"name":"mit Schafskäse","price":100},{"name":"mit Käse","price":50},{"name":"Joghurtsauce","price":0},{"name":"Cocktailsauce","price":0},{"name":"scharfe Sauce","price":0},{"name":"Ketchup","price":0},{"name":"Mayonnaise","price":0}]'
WHERE slug = 'doener';

-- Schüler Döner
UPDATE products SET variants = '[{"name":"ohne Zwiebeln","price":0},{"name":"ohne Rotkraut","price":0},{"name":"ohne Eisbergsalat","price":0},{"name":"ohne Peperoni","price":0},{"name":"ohne Tomaten","price":0},{"name":"ohne Mais","price":0},{"name":"mit Käse","price":50},{"name":"Joghurtsauce","price":0},{"name":"Cocktailsauce","price":0},{"name":"scharfe Sauce","price":0},{"name":"Ketchup","price":0},{"name":"Mayonnaise","price":0}]'
WHERE slug = 'schueler-doener';

-- Döner vegetarisch
UPDATE products SET variants = '[{"name":"ohne Zwiebeln","price":0},{"name":"ohne Rotkraut","price":0},{"name":"ohne Eisbergsalat","price":0},{"name":"ohne Peperoni","price":0},{"name":"ohne Tomaten","price":0},{"name":"ohne Mais","price":0},{"name":"mit Käse","price":50},{"name":"Joghurtsauce","price":0},{"name":"Cocktailsauce","price":0},{"name":"scharfe Sauce","price":0},{"name":"Ketchup","price":0},{"name":"Mayonnaise","price":0}]'
WHERE slug = 'doener-vegetarisch';

-- Yufka Döner
UPDATE products SET variants = '[{"name":"ohne Zwiebeln","price":0},{"name":"ohne Rotkraut","price":0},{"name":"ohne Eisbergsalat","price":0},{"name":"ohne Peperoni","price":0},{"name":"ohne Tomaten","price":0},{"name":"ohne Mais","price":0},{"name":"mit Schafskäse","price":100},{"name":"mit Käse","price":50},{"name":"Joghurtsauce","price":0},{"name":"Cocktailsauce","price":0},{"name":"scharfe Sauce","price":0},{"name":"Ketchup","price":0},{"name":"Mayonnaise","price":0}]'
WHERE slug = 'yufka-doener';

-- Yufka vegetarisch
UPDATE products SET variants = '[{"name":"ohne Zwiebeln","price":0},{"name":"ohne Rotkraut","price":0},{"name":"ohne Eisbergsalat","price":0},{"name":"ohne Peperoni","price":0},{"name":"ohne Tomaten","price":0},{"name":"ohne Mais","price":0},{"name":"mit Käse","price":50},{"name":"Joghurtsauce","price":0},{"name":"Cocktailsauce","price":0},{"name":"scharfe Sauce","price":0},{"name":"Ketchup","price":0},{"name":"Mayonnaise","price":0}]'
WHERE slug = 'yufka-vegetarisch';

-- Döner Teller
UPDATE products SET variants = '[{"name":"ohne Zwiebeln","price":0},{"name":"ohne Rotkraut","price":0},{"name":"ohne Eisbergsalat","price":0},{"name":"ohne Peperoni","price":0},{"name":"ohne Tomaten","price":0},{"name":"ohne Mais","price":0},{"name":"mit Schafskäse","price":100},{"name":"mit Käse","price":50},{"name":"Joghurtsauce","price":0},{"name":"Cocktailsauce","price":0},{"name":"scharfe Sauce","price":0},{"name":"Ketchup","price":0},{"name":"Mayonnaise","price":0}]'
WHERE slug = 'doener-teller';

-- Döner Box mit Pommes
UPDATE products SET variants = '[{"name":"mit Schafskäse","price":100},{"name":"mit Käse","price":50},{"name":"Joghurtsauce","price":0},{"name":"Cocktailsauce","price":0},{"name":"scharfe Sauce","price":0},{"name":"Ketchup","price":0},{"name":"Mayonnaise","price":0}]'
WHERE slug = 'doener-box-pommes';

-- Döner Box nur Fleisch
UPDATE products SET variants = '[{"name":"mit Schafskäse","price":100},{"name":"mit Käse","price":50},{"name":"Joghurtsauce","price":0},{"name":"Cocktailsauce","price":0},{"name":"scharfe Sauce","price":0},{"name":"Ketchup","price":0},{"name":"Mayonnaise","price":0}]'
WHERE slug = 'doener-box-fleisch';
