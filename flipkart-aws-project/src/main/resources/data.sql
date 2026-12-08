-- Flipkart backend — seed data (Indian market, prices in INR)
-- Idempotent: INSERT IGNORE + the UNIQUE constraints on categories.name
-- and products.name mean re-running this file never creates duplicates.
-- Runs once at startup (spring.jpa.defer-datasource-initialization=true)
-- and is disabled in tests (see src/test/resources/application.properties).

INSERT IGNORE INTO categories (name, description) VALUES
  ('electronics', 'Phones, laptops, TVs, audio and gadgets'),
  ('fashion', 'Clothing, footwear and accessories'),
  ('home & kitchen', 'Cookware, storage, bedding and home essentials'),
  ('books', 'Fiction, non-fiction and exam preparation');

INSERT IGNORE INTO products (name, description, price, stock_quantity, category, image_url, rating, created_at) VALUES
  ('boAt BassHeads 100 Wired Earphones', 'In-ear wired earphones with mic and 10mm drivers', 399.00, 120, 'electronics', NULL, 4.3, NOW()),
  ('Samsung Galaxy M34 5G (6GB, 128GB)', '6.5-inch sAMOLED display, 6000mAh battery, 50MP triple camera', 16999.00, 45, 'electronics', NULL, 4.4, NOW()),
  ('HP 15s Laptop, Ryzen 5 5500U, 8GB, 512GB SSD', '15.6-inch FHD laptop for work and study', 42990.00, 20, 'electronics', NULL, 4.5, NOW()),
  ('Mi 43-inch 4K Smart TV', '4K HDR smart TV with Dolby Vision and 20W speakers', 24999.00, 15, 'electronics', NULL, 4.2, NOW()),
  ('Levi''s Men''s 511 Slim Fit Jeans', 'Stretch denim slim fit jeans, mid-rise, dark wash', 2799.00, 80, 'fashion', NULL, 4.4, NOW()),
  ('Nike Revolution 7 Running Shoes', 'Lightweight mesh running shoes for daily training', 3495.00, 60, 'fashion', NULL, 4.5, NOW()),
  ('Allen Solly Men''s Polo T-Shirt', 'Cotton pique polo t-shirt, regular fit', 1299.00, 150, 'fashion', NULL, 4.3, NOW()),
  ('Biba Women''s Floral Kurta', 'Straight cotton kurta with floral print, 3/4 sleeves', 1499.00, 70, 'fashion', NULL, 4.4, NOW()),
  ('Prestige Iris Induction Cooktop', '1200W induction cooktop with touch controls and auto shut-off', 2895.00, 40, 'home & kitchen', NULL, 4.3, NOW()),
  ('Milton Thermosteel Flip Lid Flask 1L', 'Double-wall vacuum insulated stainless steel flask, 24h hot/cold', 799.00, 200, 'home & kitchen', NULL, 4.6, NOW()),
  ('Wakefit Memory Foam Pillow (Set of 2)', 'Hypoallergenic memory foam pillows with removable covers', 999.00, 90, 'home & kitchen', NULL, 4.2, NOW()),
  ('Atomic Habits by James Clear', 'Tiny changes, remarkable results — habit-building bestseller', 599.00, 110, 'books', NULL, 4.8, NOW()),
  ('The Psychology of Money by Morgan Housel', 'Timeless lessons on wealth, greed and happiness', 349.00, 130, 'books', NULL, 4.7, NOW()),
  ('Wings of Fire by A.P.J. Abdul Kalam', 'Autobiography of the former President of India', 299.00, 95, 'books', NULL, 4.8, NOW());
