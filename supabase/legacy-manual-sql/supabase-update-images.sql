-- Update Bilder für alle Produkte mit echten Bildpfaden

-- =====================================================
-- MENÜS
-- =====================================================
UPDATE products SET "imageUrl" = '/images/doener-kebap-premium.jpg' WHERE slug = 'menue-1-doener';
UPDATE products SET "imageUrl" = '/images/pizza-real.jpg' WHERE slug = 'menue-2-pizza';
UPDATE products SET "imageUrl" = '/images/pizza-real.jpg' WHERE slug = 'menue-3-pizza';
UPDATE products SET "imageUrl" = '/images/kids-menu-1.jpg' WHERE slug = 'kindermenue-1';

-- =====================================================
-- DÖNER
-- =====================================================
UPDATE products SET "imageUrl" = '/images/jumbo-doener.jpg' WHERE slug = 'jumbo-doener';
UPDATE products SET "imageUrl" = '/images/doener-kebap.jpg' WHERE slug = 'schueler-doener';
UPDATE products SET "imageUrl" = '/images/doener-kebap-premium.jpg' WHERE slug = 'doener';
UPDATE products SET "imageUrl" = '/images/doener-vegetarisch.jpg' WHERE slug = 'doener-vegetarisch';
UPDATE products SET "imageUrl" = '/images/yufka-vegetarisch.jpg' WHERE slug = 'yufka-vegetarisch';
UPDATE products SET "imageUrl" = '/images/yufka-doener.jpg' WHERE slug = 'yufka-doener';
UPDATE products SET "imageUrl" = '/images/doener-teller.jpg' WHERE slug = 'doener-teller';
UPDATE products SET "imageUrl" = '/images/doener-box-pommes.jpg' WHERE slug = 'doener-box-pommes';
UPDATE products SET "imageUrl" = '/images/doener-box-fleisch.jpg' WHERE slug = 'doener-box-fleisch';
UPDATE products SET "imageUrl" = '/images/sucuk-brot.jpg' WHERE slug = 'sucuk-brot';

-- =====================================================
-- PIZZA
-- =====================================================
UPDATE products SET "imageUrl" = '/images/pizza-margherita.jpg' WHERE slug = 'pizza-margherita';
UPDATE products SET "imageUrl" = '/images/pizza-real.jpg' WHERE slug = 'pizza-truthahn';
UPDATE products SET "imageUrl" = '/images/pizza-real.jpg' WHERE slug = 'pizza-putenkeule';
UPDATE products SET "imageUrl" = '/images/pizza-real.jpg' WHERE slug = 'pizza-truthahn-salami';
UPDATE products SET "imageUrl" = '/images/pizza-real.jpg' WHERE slug = 'pizza-funghi';
UPDATE products SET "imageUrl" = '/images/pizza-sucuk.jpg' WHERE slug = 'pizza-sucuk';
UPDATE products SET "imageUrl" = '/images/pizza-real.jpg' WHERE slug = 'pizza-quattro-stagioni';
UPDATE products SET "imageUrl" = '/images/pizza-real.jpg' WHERE slug = 'pizza-milano';
UPDATE products SET "imageUrl" = '/images/pizza-real.jpg' WHERE slug = 'pizza-tonno';
UPDATE products SET "imageUrl" = '/images/pizza-real.jpg' WHERE slug = 'pizza-hawaii';
UPDATE products SET "imageUrl" = '/images/pizza-real.jpg' WHERE slug = 'pizza-amore';
UPDATE products SET "imageUrl" = '/images/pizza-real.jpg' WHERE slug = 'pizza-vier-jahreszeiten';
UPDATE products SET "imageUrl" = '/images/pizza-real.jpg' WHERE slug = 'pizza-mozzarella';
UPDATE products SET "imageUrl" = '/images/pizza-doener.jpg' WHERE slug = 'pizza-doener';
UPDATE products SET "imageUrl" = '/images/pizza-real.jpg' WHERE slug = 'pizza-calwer';
UPDATE products SET "imageUrl" = '/images/pizza-real.jpg' WHERE slug = 'pizza-wunderbar';
UPDATE products SET "imageUrl" = '/images/pizza-vegetarisch.jpg' WHERE slug = 'pizza-vegetarisch';
UPDATE products SET "imageUrl" = '/images/pizza-real.jpg' WHERE slug = 'pizza-diavolo';
UPDATE products SET "imageUrl" = '/images/pizza-real.jpg' WHERE slug = 'pizza-al-capone';
UPDATE products SET "imageUrl" = '/images/pizza-real.jpg' WHERE slug = 'pizza-sardegna';
UPDATE products SET "imageUrl" = '/images/pizza-special.jpg' WHERE slug = 'pizza-special';

-- =====================================================
-- FALAFEL
-- =====================================================
UPDATE products SET "imageUrl" = '/images/falafel-teller.jpg' WHERE slug = 'falafel-teller';
UPDATE products SET "imageUrl" = '/images/falafel-fladenbrot.jpg' WHERE slug = 'falafel-im-fladenbrot';
UPDATE products SET "imageUrl" = '/images/falafel-yufka.jpg' WHERE slug = 'falafel-im-yufka';

-- =====================================================
-- TEIGGERICHTE / PIDE
-- =====================================================
UPDATE products SET "imageUrl" = '/images/pide-kaese.jpg' WHERE slug = 'pide-mit-kaese';
UPDATE products SET "imageUrl" = '/images/pide-spinat.jpg' WHERE slug = 'pide-mit-spinat-und-kaese';
UPDATE products SET "imageUrl" = '/images/pide-hackfleisch.jpg' WHERE slug = 'pide-mit-hackfleisch';
UPDATE products SET "imageUrl" = '/images/pide-doener.jpg' WHERE slug = 'pide-mit-doenerfleisch';
UPDATE products SET "imageUrl" = '/images/lahmacun-klassisch.jpg' WHERE slug = 'lahmacun';

-- =====================================================
-- CALZONE
-- =====================================================
UPDATE products SET "imageUrl" = '/images/calzone-super.jpg' WHERE slug = 'calzone-super';
UPDATE products SET "imageUrl" = '/images/vegetarische-calzone.jpg' WHERE slug = 'vegetarische-calzone';
UPDATE products SET "imageUrl" = '/images/calzone-italia-mozzarella.jpg' WHERE slug = 'calzone-italia-mozzarella';
UPDATE products SET "imageUrl" = '/images/calzone-calwer.jpg' WHERE slug = 'calzone-calwer';

-- =====================================================
-- POMMES
-- =====================================================
UPDATE products SET "imageUrl" = '/images/pommes-frites.jpg' WHERE slug = 'pommes-frites';
UPDATE products SET "imageUrl" = '/images/pommes-salat-box.jpg' WHERE slug = 'pommes-frites-salat-box';

-- =====================================================
-- SALATE
-- =====================================================
UPDATE products SET "imageUrl" = '/images/salat-nizza.jpg' WHERE slug = 'salat-nizza';
UPDATE products SET "imageUrl" = '/images/gemischter-salat.jpg' WHERE slug = 'gemischter-salat';
UPDATE products SET "imageUrl" = '/images/hirtensalat.jpg' WHERE slug = 'hirtensalat';

-- =====================================================
-- SAUCEN
-- =====================================================
UPDATE products SET "imageUrl" = '/images/sauce-ketchup.jpg' WHERE slug = 'ketchup-dip';
UPDATE products SET "imageUrl" = '/images/sauce-mayo.jpg' WHERE slug = 'mayonnaise-dip';
UPDATE products SET "imageUrl" = '/images/sauce-cocktail.jpg' WHERE slug = 'cocktailsauce-dip';
UPDATE products SET "imageUrl" = '/images/sauce-joghurt.jpg' WHERE slug = 'joghurtsauce-dip';
UPDATE products SET "imageUrl" = '/images/sauce-scharf.jpg' WHERE slug = 'scharfe-sauce-dip';

-- =====================================================
-- GETRÄNKE
-- =====================================================
UPDATE products SET "imageUrl" = '/images/cola-dose-033.jpg' WHERE slug = 'cola-033';
UPDATE products SET "imageUrl" = '/images/getraenk-1l.jpg' WHERE slug = 'cola-1l';
UPDATE products SET "imageUrl" = '/images/fanta-dose-033.jpg' WHERE slug = 'fanta-033';
UPDATE products SET "imageUrl" = '/images/sprite-dose.jpg' WHERE slug = 'sprite-033';
UPDATE products SET "imageUrl" = '/images/ayran.jpg' WHERE slug = 'ayran';
UPDATE products SET "imageUrl" = '/images/wasser-05l.jpg' WHERE slug = 'wasser-05';
UPDATE products SET "imageUrl" = '/images/drinks-real.jpg' WHERE slug = 'durstloescher';
