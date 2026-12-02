// Lokale Menü-Daten als Fallback wenn Supabase/MySQL nicht verfügbar sind.
// Basiert auf der offiziellen Speisekarte von calwer-pizza.de

const DÖNER_EXTRAS = [
  { name: 'ohne Zwiebeln', price: 0 },
  { name: 'ohne Rotkraut', price: 0 },
  { name: 'ohne Eisbergsalat', price: 0 },
  { name: 'ohne Peperoni', price: 0 },
  { name: 'ohne Tomaten', price: 0 },
  { name: 'ohne Mais', price: 0 },
  { name: 'mit Schafskäse', price: 100 },
  { name: 'mit Käse', price: 50 },
];

// Einzige Quelle für Calzone-/Pide-Extras (Slice 1, Phase A/C): vorher waren dieselben
// 20 Einträge unabhängig in CalzoneConfigDialog.tsx UND PideConfigDialog.tsx hardcodiert
// UND dem Server (shared/order-validation.ts) komplett unbekannt, da diese Produkte hier
// `variants: null` hatten. "mit Knoblauch" (1,00€ bei Calzone/Pide, aber 0€ bei Pizza)
// konnte dadurch serverseitig nicht erzwungen werden, ohne Pizza fälschlich zu verteuern
// (siehe shared/order-validation.test.ts). Jetzt greift der bereits vorgesehene
// Per-Produkt-Override (`productOption` in minUnitPrice) statt der globalen Tabelle.
const CALZONE_PIDE_EXTRAS = [
  { name: 'mit Knoblauch', price: 100 },
  { name: 'mit Oliven', price: 100 },
  { name: 'mit Thunfisch', price: 100 },
  { name: 'mit Sardellen', price: 100 },
  { name: 'mit Kapern', price: 100 },
  { name: 'mit Champignons', price: 100 },
  { name: 'mit Artischocken', price: 100 },
  { name: 'mit Paprika', price: 100 },
  { name: 'mit Zwiebeln', price: 100 },
  { name: 'mit Peperoni', price: 100 },
  { name: 'mit Mais', price: 100 },
  { name: 'mit Ananas', price: 100 },
  { name: 'mit Spinat', price: 100 },
  { name: 'mit Broccoli', price: 100 },
  { name: 'mit Rucola', price: 100 },
  { name: 'mit Gorgonzola', price: 100 },
  { name: 'mit Mozzarella', price: 100 },
  { name: 'mit Schafskäse', price: 100 },
  { name: 'mit Ei', price: 50 },
  { name: 'mit Sauce Hollandaise', price: 100 },
];

export const LOCAL_CATEGORIES = [
  { id: 1, name: 'Menüs', slug: 'menues', sortOrder: 1, isActive: true, description: null, imageUrl: null, createdAt: '', updatedAt: '' },
  { id: 2, name: 'Best of Month', slug: 'best-of-month', sortOrder: 2, isActive: true, description: null, imageUrl: null, createdAt: '', updatedAt: '' },
  { id: 3, name: 'Pizza', slug: 'pizza', sortOrder: 3, isActive: true, description: null, imageUrl: null, createdAt: '', updatedAt: '' },
  { id: 4, name: 'Falafel', slug: 'falafel', sortOrder: 4, isActive: true, description: null, imageUrl: null, createdAt: '', updatedAt: '' },
  { id: 5, name: 'Teiggerichte', slug: 'teiggerichte', sortOrder: 5, isActive: true, description: null, imageUrl: null, createdAt: '', updatedAt: '' },
  { id: 6, name: 'Döner', slug: 'doener', sortOrder: 6, isActive: true, description: null, imageUrl: null, createdAt: '', updatedAt: '' },
  { id: 7, name: 'Calzone', slug: 'calzone', sortOrder: 7, isActive: true, description: null, imageUrl: null, createdAt: '', updatedAt: '' },
  { id: 8, name: 'Pommes', slug: 'pommes', sortOrder: 8, isActive: true, description: null, imageUrl: null, createdAt: '', updatedAt: '' },
  { id: 9, name: 'Salate', slug: 'salate', sortOrder: 9, isActive: true, description: null, imageUrl: null, createdAt: '', updatedAt: '' },
  { id: 10, name: 'Saucen / Dips', slug: 'saucen', sortOrder: 10, isActive: true, description: null, imageUrl: null, createdAt: '', updatedAt: '' },
  { id: 11, name: 'Alkoholfreie Getränke', slug: 'getraenke', sortOrder: 11, isActive: true, description: null, imageUrl: null, createdAt: '', updatedAt: '' },
];

let _nextId = 1;
function p(catId: number, name: string, slug: string, desc: string, price: number, img: string, sortOrder: number, hasVariants = false, variants: unknown = null, featured = false, available = true) {
  return { id: _nextId++, categoryId: catId, name, slug, description: desc, basePrice: price, imageUrl: img, hasVariants, variants: variants || null, isAvailable: available, isFeatured: featured, sortOrder, createdAt: '', updatedAt: '' };
}

const PIZZA_SIZES_SM = (base: number) => [{ name: 'Ø 26cm', price: base }, { name: 'Ø 30cm', price: base + 200 }];

export const LOCAL_PRODUCTS = [
  // Menüs
  p(1,'Menü 1 - Döner','menue-1-doener','2x Döner + 1x große Pommes + 1x Getränk (1,25l) nach Wahl',1950,'/images/menu-1.jpg',1,true,[{name:'Yufka-Variante',price:100}],true),
  p(1,'Yufka-Menü','yufka-menue','2x Yufka + 1x große Pommes + 1x Getränk (1,25l) nach Wahl',2400,'/images/yufka-menu.jpg',2,false,null,false),
  p(1,'Menü 2 - Pizza','menue-2-pizza','2x Pizza (30cm) + 2 Beilagensalate + 2x Getränke (0,33l)',3000,'/images/menu-2.jpg',3,false,null,false),
  p(1,'Menü 3 - Pizza','menue-3-pizza','1x Pizza (26cm) + 1x Beilagensalat + 1x Getränk (0,33l)',1500,'/images/menu-3.jpg',4,false,null,false),
  p(1,'Kindermenü 1','kindermenue-1','2x Schüler Döner + 1x Pommes + 2x Durstlöscher (0,5l)',1500,'/images/kids-menu-1.jpg',5,false,null,false),

  // Döner
  p(6,'Döner','doener','Dönerfleisch (Kalb), Salat, Tomaten, Zwiebeln, Sauce',900,'/images/doener.jpg',1,true,DÖNER_EXTRAS,true),
  p(6,'Jumbo Döner','jumbo-doener','Extra großer Döner im Fladenbrot',1100,'/images/jumbo-doener.jpg',2,true,DÖNER_EXTRAS,true),
  p(6,'Schüler Döner','schueler-doener','Kleiner Döner für Schüler',700,'/images/schueler-doener.jpg',3,true,DÖNER_EXTRAS,false),
  p(6,'Döner vegetarisch','doener-vegetarisch','Mit Käse statt Fleisch',700,'/images/doener-vegetarisch.jpg',4,true,DÖNER_EXTRAS,false),
  p(6,'Yufka Döner','yufka-doener','Döner im dünnen Fladenbrot',1000,'/images/yufka-doener.jpg',5,true,DÖNER_EXTRAS,true),
  p(6,'Yufka vegetarisch','yufka-vegetarisch','Vegetarisch im Yufka',800,'/images/yufka-vegetarisch.jpg',6,true,DÖNER_EXTRAS,false),
  p(6,'Döner Teller','doener-teller','Mit Pommes und Salat',1200,'/images/doener-teller.jpg',7,true,DÖNER_EXTRAS,true),
  p(6,'Döner Box mit Pommes','doener-box-pommes','Döner-Fleisch mit Pommes',800,'/images/doener-box.jpg',8,false,null,false),
  p(6,'Döner Box nur Fleisch','doener-box-fleisch','Döner-Fleisch pur',900,'/images/doener-box-fleisch.jpg',9,false,null,false),
  p(6,'Sucuk Brot','sucuk-brot','Türkische Knoblauchwurst im Brot',800,'/images/sucuk.jpg',10,false,null,false),
  p(6,'Lahmacun','lahmacun','Türkische Pizza mit Hackfleisch',600,'/images/lahmacun.jpg',11,false,null,false),

  // Pizza
  p(3,'Pizza Margherita','pizza-margherita','Tomatensauce, Käse',700,'/images/pizza-margherita.jpg',1,true,PIZZA_SIZES_SM(700),true),
  p(3,'Pizza Truthahn','pizza-truthahn','Mit Truthahn-Salami',800,'/images/pizza-truthahn.jpg',2,true,PIZZA_SIZES_SM(800),false),
  p(3,'Pizza Putenkeule','pizza-putenkeule','Mit Putenschinken',800,'/images/pizza-putenkeule.jpg',3,true,PIZZA_SIZES_SM(800),false),
  p(3,'Pizza Funghi','pizza-funghi','Mit Champignons',850,'/images/pizza-funghi.jpg',4,true,PIZZA_SIZES_SM(850),false),
  p(3,'Pizza Sucuk','pizza-sucuk','Mit Knoblauchwurst',900,'/images/pizza-sucuk.jpg',5,true,PIZZA_SIZES_SM(900),false),
  p(3,'Pizza Tonno','pizza-tonno','Mit Thunfisch',900,'/images/pizza-tonno.jpg',6,true,PIZZA_SIZES_SM(900),false),
  p(3,'Pizza Hawaii','pizza-hawaii','Mit Pute und Ananas',800,'/images/pizza-hawaii.jpg',7,true,PIZZA_SIZES_SM(800),false),
  p(3,'Pizza Döner','pizza-doener','Mit Hackfleisch vom Drehspieß',900,'/images/pizza-doener.jpg',8,true,PIZZA_SIZES_SM(900),true),
  p(3,'Pizza Diavolo','pizza-diavolo','Scharf: Truthahn-Salami, Peperoni',1000,'/images/pizza-diavolo.jpg',9,true,PIZZA_SIZES_SM(1000),false),
  p(3,'Pizza Vegetarisch','pizza-vegetarisch','Peperoni, Oliven, Paprika, Champignons',1100,'/images/pizza-vegetarisch.jpg',10,true,PIZZA_SIZES_SM(1100),false),
  p(3,'Pizza Calwer','pizza-calwer','Scharf, Pute, Champignons',900,'/images/pizza-calwer.jpg',11,true,PIZZA_SIZES_SM(900),false),
  p(3,'Pizza Wunderbar','pizza-wunderbar','Döner, Paprika, Champignons, Zwiebeln',1100,'/images/pizza-wunderbar.jpg',12,true,PIZZA_SIZES_SM(1100),false),
  p(3,'Pizza Special','pizza-special','Die Luxus-Pizza',1100,'/images/pizza-special.jpg',13,true,PIZZA_SIZES_SM(1100),false),
  p(3,'Pizza Milano','pizza-milano','Putensalami, Thunfisch, Ei, Paprika',1050,'/images/pizza-milano.jpg',14,true,PIZZA_SIZES_SM(1050),false),
  p(3,'Pizza Quattro Stagioni','pizza-quattro-stagioni','4 Jahreszeiten',1050,'/images/pizza-quattro-stagioni.jpg',15,true,PIZZA_SIZES_SM(1050),false),
  p(3,'Pizza Mozzarella','pizza-mozzarella','Mit Mozzarella, Pute, Tomaten',900,'/images/pizza-mozzarella.jpg',16,true,PIZZA_SIZES_SM(900),false),
  p(3,'Pizza Amore','pizza-amore','Mit Pute und Zwiebeln',900,'/images/pizza-amore.jpg',17,true,PIZZA_SIZES_SM(900),false),
  p(3,'Pizza Al Capone','pizza-al-capone','Sucuk, Paprika, Champignons',1000,'/images/pizza-al-capone.jpg',18,true,PIZZA_SIZES_SM(1000),false),
  p(3,'Pizza Sardegna','pizza-sardegna','Pute, Artischocken, Paprika, Champignons',1000,'/images/pizza-sardegna.jpg',19,true,PIZZA_SIZES_SM(1000),false),
  p(3,'Pizza Vier Jahreszeiten','pizza-vier-jahreszeiten','Truthahn, Mozzarella, Pilze, Paprika',1000,'/images/pizza-vier-jahreszeiten.jpg',20,true,PIZZA_SIZES_SM(1000),false),
  p(3,'Pizza Truthahn-Salami','pizza-truthahn-salami','Truthahn-Salami + Putenschinken',900,'/images/pizza-truthahn-salami.jpg',21,true,PIZZA_SIZES_SM(900),false),

  // Falafel
  p(4,'Falafel im Fladenbrot','falafel-im-fladenbrot','Mit Salat und Sauce nach Wahl',600,'/images/falafel.jpg',1,false,null,false),
  p(4,'Falafel im Yufka','falafel-im-yufka','Mit Salat und Sauce nach Wahl',700,'/images/falafel-yufka.jpg',2,false,null,false),
  p(4,'Falafel-Teller','falafel-teller','Mit Pommes und Salat',950,'/images/falafel-teller.jpg',3,false,null,false),

  // Teiggerichte
  p(5,'Pide mit Käse','pide-mit-kaese','Türkisches Fladenbrot mit Käse',900,'/images/pide-kaese.jpg',1,true,CALZONE_PIDE_EXTRAS,false),
  p(5,'Pide mit Spinat & Käse','pide-mit-spinat-und-kaese','Türkisches Fladenbrot mit Spinat und Käse',1100,'/images/pide-spinat.jpg',2,true,CALZONE_PIDE_EXTRAS,false),
  p(5,'Pide mit Hackfleisch','pide-mit-hackfleisch','Türkisches Fladenbrot mit Hackfleisch',1100,'/images/pide-hackfleisch.jpg',3,true,CALZONE_PIDE_EXTRAS,false),
  p(5,'Pide mit Dönerfleisch','pide-mit-doenerfleisch','Türkisches Fladenbrot mit Dönerfleisch',1100,'/images/pide-doener.jpg',4,true,CALZONE_PIDE_EXTRAS,false),

  // Calzone
  p(7,'Calzone Super','calzone-super','Truthahnsalami, Putenschinken, Champignons, Thunfisch',1150,'/images/calzone.jpg',1,true,CALZONE_PIDE_EXTRAS,false),
  p(7,'Vegetarische Calzone','vegetarische-calzone','Artischocken, Champignons, Paprika',1050,'/images/calzone.jpg',2,true,CALZONE_PIDE_EXTRAS,false),
  p(7,'Calzone Italia Mozzarella','calzone-italia-mozzarella','Truthahnsalami, Putenschinken, Mozzarella',1000,'/images/calzone.jpg',3,true,CALZONE_PIDE_EXTRAS,false),
  p(7,'Calzone Calwer','calzone-calwer','Truthahnsalami, Putenschinken, Artischocken',1150,'/images/calzone.jpg',4,true,CALZONE_PIDE_EXTRAS,false),

  // Pommes
  p(8,'Pommes frites','pommes-frites','Knusprig mit Ketchup und Mayonnaise',400,'/images/pommes.jpg',1,true,[{name:'Klein',price:400},{name:'Groß',price:600}],false),

  // Salate
  p(9,'Salat Nizza','salat-nizza','Mit Thunfisch und Dressing nach Wahl',700,'/images/salat-nizza.jpg',1,false,null,false),
  p(9,'Gemischter Salat','gemischter-salat','Mit Rotkraut und Dressing nach Wahl',700,'/images/gemischter-salat.jpg',2,false,null,false),
  p(9,'Hirtensalat','hirtensalat','Mit Schafskäse und Oliven',800,'/images/hirtensalat.jpg',3,false,null,false),

  // Saucen
  p(10,'Ketchup','ketchup-dip','',50,'/images/sauce.jpg',1,false,null,false),
  p(10,'Mayonnaise','mayonnaise-dip','',50,'/images/sauce.jpg',2,false,null,false),
  p(10,'Cocktailsauce','cocktailsauce-dip','',100,'/images/sauce.jpg',3,false,null,false),
  p(10,'Joghurtsauce','joghurtsauce-dip','',100,'/images/sauce.jpg',4,false,null,false),
  p(10,'Scharfe Sauce','scharfe-sauce-dip','',100,'/images/sauce.jpg',5,false,null,false),

  // Getränke
  p(11,'Cola 0,33l','cola-033','Coca-Cola',250,'/images/cola.jpg',1,false,null,false),
  p(11,'Cola Zero 0,33l','cola-zero-033','Coca-Cola Zero',250,'/images/cola-zero.jpg',2,false,null,false),
  p(11,'Fanta 0,33l','fanta-033','Fanta Orange',250,'/images/fanta.jpg',3,false,null,false),
  p(11,'Sprite 0,33l','sprite-033','Sprite',250,'/images/sprite.jpg',4,false,null,false),
  p(11,'Mezzo Mix 0,33l','mezzo-mix-033','Mezzo Mix',250,'/images/mezzo-mix.jpg',5,false,null,false),
  p(11,'Ayran','ayran','Türkisches Joghurtgetränk',150,'/images/ayran.jpg',6,false,null,false),
  p(11,'Wasser 0,5l','wasser-05','Stilles oder mit Kohlensäure',200,'/images/wasser.jpg',7,false,null,false),
  p(11,'Apfelschorle 0,5l','apfelschorle-05','Apfelschorle',250,'/images/apfelschorle.jpg',8,false,null,false),
];
