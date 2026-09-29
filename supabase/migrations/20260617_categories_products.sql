-- Migration: Fehlende categories + products + orders + orderItems Tabellen
-- Diese Tabellen existierten im supabase-setup.sql, wurden aber nie als Migration ausgeführt.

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

-- Row Level Security
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE "orderItems" ENABLE ROW LEVEL SECURITY;

-- Policies (idempotent mit IF NOT EXISTS Pattern via DO block)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'categories_public_read') THEN
    CREATE POLICY categories_public_read ON categories FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'products_public_read') THEN
    CREATE POLICY products_public_read ON products FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'orders_insert') THEN
    CREATE POLICY orders_insert ON orders FOR INSERT WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'orders_read') THEN
    CREATE POLICY orders_read ON orders FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'orderitems_insert') THEN
    CREATE POLICY orderitems_insert ON "orderItems" FOR INSERT WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'orderitems_read') THEN
    CREATE POLICY orderitems_read ON "orderItems" FOR SELECT USING (true);
  END IF;
  -- Service role braucht volle Rechte für Admin-Tests
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'categories_service_all') THEN
    CREATE POLICY categories_service_all ON categories FOR ALL USING (auth.role() = 'service_role') WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'products_service_all') THEN
    CREATE POLICY products_service_all ON products FOR ALL USING (auth.role() = 'service_role') WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'orders_service_all') THEN
    CREATE POLICY orders_service_all ON orders FOR ALL USING (auth.role() = 'service_role') WITH CHECK (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'orderitems_service_all') THEN
    CREATE POLICY orderitems_service_all ON "orderItems" FOR ALL USING (auth.role() = 'service_role') WITH CHECK (true);
  END IF;
END $$;
