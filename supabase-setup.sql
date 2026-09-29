-- Supabase Setup für Calwer Kebap
-- Führe dieses Script im Supabase SQL Editor aus (Dashboard → SQL Editor → New Query)

-- 1. Kategorien-Tabelle
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL UNIQUE,
  description TEXT,
  "imageUrl" VARCHAR(500),
  "sortOrder" INTEGER DEFAULT 0,
  "isActive" BOOLEAN DEFAULT true,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Produkte-Tabelle
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  "categoryId" INTEGER REFERENCES categories(id),
  name VARCHAR(255) NOT NULL,
  slug VARCHAR(255) NOT NULL,
  description TEXT,
  "basePrice" INTEGER NOT NULL,
  "imageUrl" VARCHAR(500),
  "hasVariants" BOOLEAN DEFAULT false,
  variants JSONB,
  "isAvailable" BOOLEAN DEFAULT true,
  "isFeatured" BOOLEAN DEFAULT false,
  "sortOrder" INTEGER DEFAULT 0,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Bestellungen-Tabelle
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  "orderNumber" VARCHAR(50) NOT NULL UNIQUE,
  status VARCHAR(20) DEFAULT 'pending',
  "customerName" VARCHAR(255) NOT NULL,
  "customerEmail" VARCHAR(255),
  "customerPhone" VARCHAR(50) NOT NULL,
  "deliveryStreet" VARCHAR(255) NOT NULL,
  "deliveryHouseNumber" VARCHAR(20) NOT NULL,
  "deliveryFloor" VARCHAR(50),
  "deliveryPostalCode" VARCHAR(10) NOT NULL,
  "deliveryCity" VARCHAR(100) NOT NULL,
  "deliveryNotes" TEXT,
  subtotal INTEGER NOT NULL,
  "deliveryFee" INTEGER DEFAULT 0,
  discount INTEGER DEFAULT 0,
  total INTEGER NOT NULL,
  "paymentMethod" VARCHAR(20) NOT NULL,
  "paymentStatus" VARCHAR(20) DEFAULT 'pending',
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Bestellpositionen-Tabelle
CREATE TABLE IF NOT EXISTS "orderItems" (
  id SERIAL PRIMARY KEY,
  "orderId" INTEGER REFERENCES orders(id),
  "productId" INTEGER REFERENCES products(id),
  "productName" VARCHAR(255) NOT NULL,
  variant VARCHAR(100),
  quantity INTEGER NOT NULL,
  "unitPrice" INTEGER NOT NULL,
  "totalPrice" INTEGER NOT NULL,
  "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Row Level Security aktivieren
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE "orderItems" ENABLE ROW LEVEL SECURITY;

-- 6. Policies für öffentlichen Lesezugriff
CREATE POLICY "Kategorien sind öffentlich lesbar" ON categories FOR SELECT USING (true);
CREATE POLICY "Produkte sind öffentlich lesbar" ON products FOR SELECT USING (true);
CREATE POLICY "Bestellungen können erstellt werden" ON orders FOR INSERT WITH CHECK (true);
CREATE POLICY "Bestellpositionen können erstellt werden" ON "orderItems" FOR INSERT WITH CHECK (true);

-- 7. Speisekarte-Daten einfügen

-- Kategorien
INSERT INTO categories (name, slug, description, "imageUrl", "sortOrder", "isActive") VALUES
('Pizza', 'pizza', 'Unsere leckeren Pizzen', '/images/pizza.jpg', 1, true),
('Döner & Kebap', 'doener-kebap', 'Döner und Kebap Spezialitäten', '/images/doener.jpg', 2, true),
('Burger', 'burger', 'Saftige Burger', '/images/burger.jpg', 3, true),
('Salate', 'salate', 'Frische Salate', '/images/salat.jpg', 4, true),
('Getränke', 'getraenke', 'Erfrischende Getränke', '/images/getraenke.jpg', 5, true),
('Beilagen', 'beilagen', 'Leckere Beilagen', '/images/pommes.jpg', 6, true);

-- Pizza Produkte
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "hasVariants", variants, "sortOrder") VALUES
('Pizza Margherita', 'pizza-margherita', 'Tomatensoße, Käse, Oregano', 850, '/images/pizza-margherita.jpg', 1, true, '[{"name": "Klein (26cm)", "price": 850}, {"name": "Groß (32cm)", "price": 1050}]', 1),
('Pizza Salami', 'pizza-salami', 'Tomatensoße, Käse, Salami', 950, '/images/pizza-salami.jpg', 1, true, '[{"name": "Klein (26cm)", "price": 950}, {"name": "Groß (32cm)", "price": 1150}]', 2),
('Pizza Funghi', 'pizza-funghi', 'Tomatensoße, Käse, Champignons', 900, '/images/pizza-funghi.jpg', 1, true, '[{"name": "Klein (26cm)", "price": 900}, {"name": "Groß (32cm)", "price": 1100}]', 3),
('Pizza Hawaii', 'pizza-hawaii', 'Tomatensoße, Käse, Schinken, Ananas', 1000, '/images/pizza-hawaii.jpg', 1, true, '[{"name": "Klein (26cm)", "price": 1000}, {"name": "Groß (32cm)", "price": 1200}]', 4),
('Pizza Tonno', 'pizza-tonno', 'Tomatensoße, Käse, Thunfisch, Zwiebeln', 1050, '/images/pizza-tonno.jpg', 1, true, '[{"name": "Klein (26cm)", "price": 1050}, {"name": "Groß (32cm)", "price": 1250}]', 5),
('Pizza Quattro Stagioni', 'pizza-quattro-stagioni', 'Tomatensoße, Käse, Schinken, Salami, Champignons, Artischocken', 1100, '/images/pizza-quattro-stagioni.jpg', 1, true, '[{"name": "Klein (26cm)", "price": 1100}, {"name": "Groß (32cm)", "price": 1300}]', 6);

-- Döner & Kebap Produkte
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "hasVariants", variants, "sortOrder") VALUES
('Döner Kebap', 'doener-kebap', 'Im Fladenbrot mit Salat und Soße', 750, '/images/doener.jpg', 2, false, null, 1),
('Döner Teller', 'doener-teller', 'Mit Reis, Salat und Soße', 1200, '/images/doener-teller.jpg', 2, false, null, 2),
('Döner Box', 'doener-box', 'Mit Pommes und Soße', 900, '/images/doener-box.jpg', 2, false, null, 3),
('Lahmacun', 'lahmacun', 'Türkische Pizza mit Hackfleisch', 650, '/images/lahmacun.jpg', 2, false, null, 4),
('Dürüm Döner', 'dueruem-doener', 'Im Yufka-Fladenbrot gerollt', 850, '/images/dueruem.jpg', 2, false, null, 5),
('Iskender Kebap', 'iskender-kebap', 'Mit Tomatensoße und Joghurt', 1400, '/images/iskender.jpg', 2, false, null, 6);

-- Burger Produkte
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "hasVariants", "sortOrder") VALUES
('Cheeseburger', 'cheeseburger', 'Mit Käse, Salat, Tomaten, Zwiebeln', 650, '/images/cheeseburger.jpg', 3, false, 1),
('Hamburger', 'hamburger', 'Klassisch mit Salat, Tomaten, Zwiebeln', 600, '/images/hamburger.jpg', 3, false, 2),
('Chicken Burger', 'chicken-burger', 'Mit knusprigem Hähnchen', 750, '/images/chicken-burger.jpg', 3, false, 3),
('Döner Burger', 'doener-burger', 'Mit Dönerfleisch und Soße', 800, '/images/doener-burger.jpg', 3, false, 4);

-- Salate Produkte
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "hasVariants", "sortOrder") VALUES
('Gemischter Salat', 'gemischter-salat', 'Frischer Salat mit Dressing', 550, '/images/salat-gemischt.jpg', 4, false, 1),
('Salat mit Hähnchen', 'salat-haehnchen', 'Mit gegrilltem Hähnchenfleisch', 950, '/images/salat-haehnchen.jpg', 4, false, 2),
('Salat mit Dönerfleisch', 'salat-doener', 'Mit frischem Dönerfleisch', 950, '/images/salat-doener.jpg', 4, false, 3),
('Hirtensalat', 'hirtensalat', 'Mit Schafskäse und Oliven', 750, '/images/hirtensalat.jpg', 4, false, 4);

-- Getränke Produkte
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "hasVariants", "sortOrder") VALUES
('Cola 0,33l', 'cola', 'Coca-Cola', 250, '/images/cola.jpg', 5, false, 1),
('Fanta 0,33l', 'fanta', 'Fanta Orange', 250, '/images/fanta.jpg', 5, false, 2),
('Sprite 0,33l', 'sprite', 'Sprite', 250, '/images/sprite.jpg', 5, false, 3),
('Ayran', 'ayran', 'Türkisches Joghurtgetränk', 200, '/images/ayran.jpg', 5, false, 4),
('Wasser 0,5l', 'wasser', 'Stilles oder mit Kohlensäure', 200, '/images/wasser.jpg', 5, false, 5);

-- Beilagen Produkte
INSERT INTO products (name, slug, description, "basePrice", "imageUrl", "categoryId", "hasVariants", "sortOrder") VALUES
('Pommes Frites', 'pommes', 'Knusprige Pommes', 350, '/images/pommes.jpg', 6, false, 1),
('Reis', 'reis', 'Portion Reis', 300, '/images/reis.jpg', 6, false, 2),
('Fladenbrot', 'fladenbrot', 'Frisches Fladenbrot', 150, '/images/fladenbrot.jpg', 6, false, 3),
('Tzatziki', 'tzatziki', 'Hausgemachter Tzatziki', 200, '/images/tzatziki.jpg', 6, false, 4);

-- Fertig! Die Speisekarte ist jetzt in Supabase.
