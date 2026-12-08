-- Amazon clone — seed data (US market, prices in USD)
-- Idempotent: INSERT IGNORE + the UNIQUE constraints on categories.name
-- and products.name mean re-running this file never creates duplicates.
-- Runs once at startup (spring.jpa.defer-datasource-initialization=true)
-- and is disabled in tests (see src/test/resources/application.properties).

INSERT IGNORE INTO categories (name, description) VALUES
  ('electronics', 'Phones, laptops, TVs, audio and gadgets'),
  ('fashion', 'Clothing, footwear and accessories'),
  ('home & kitchen', 'Cookware, appliances and home essentials'),
  ('books', 'Fiction, non-fiction and bestsellers');

INSERT IGNORE INTO products (name, description, price, stock_quantity, category, image_url, rating, created_at) VALUES
  ('Apple iPhone 15 (128GB) - Black', '6.1-inch Super Retina XDR display, A16 Bionic chip, 48MP camera', 799.00, 40, 'electronics', NULL, 4.7, NOW()),
  ('Apple AirPods Pro (2nd Generation) with MagSafe Case (USB-C)', 'Active Noise Cancellation, Adaptive Transparency, up to 30 hours total listening time', 249.00, 120, 'electronics', NULL, 4.6, NOW()),
  ('Sony WH-1000XM5 Wireless Noise Canceling Headphones', 'Industry-leading noise cancellation, 30-hour battery life, crystal-clear hands-free calling', 399.00, 55, 'electronics', NULL, 4.8, NOW()),
  ('Apple MacBook Air 13-inch Laptop, M3 chip, 8GB, 256GB SSD', '13.6-inch Liquid Retina display, up to 18 hours battery life', 1099.00, 18, 'electronics', NULL, 4.8, NOW()),
  ('SAMSUNG 55-Inch QLED 4K Smart TV', 'Quantum HDR, Object Tracking Sound Lite, Gaming Hub', 549.00, 22, 'electronics', NULL, 4.5, NOW()),
  ('Nike Air Zoom Pegasus 41 Running Shoes', 'Responsive Air Zoom cushioning with engineered mesh upper for daily training', 140.00, 75, 'fashion', NULL, 4.6, NOW()),
  ('Levi''s Men''s 501 Original Fit Jeans', 'Classic straight fit, button fly, 100% cotton denim', 59.00, 90, 'fashion', NULL, 4.5, NOW()),
  ('Ray-Ban Aviator Classic Gold Sunglasses', 'Gold metal frame, green G-15 lenses, 100% UV protection', 161.00, 45, 'fashion', NULL, 4.7, NOW()),
  ('KitchenAid Artisan Series 5 Stand Mixer, 5-Quart', '10 speeds, tilt-head design, includes flat beater, dough hook and wire whip', 379.00, 25, 'home & kitchen', NULL, 4.8, NOW()),
  ('Instant Pot Duo 7-in-1 Electric Pressure Cooker, 6 Quart', 'Pressure cook, slow cook, rice cooker, steamer, saute, yogurt maker and warmer', 99.00, 80, 'home & kitchen', NULL, 4.7, NOW()),
  ('Keurig K-Express Single Serve Coffee Maker', 'Brews 8, 10 or 12 oz cups, 42 oz removable reservoir, fast brewing', 89.00, 65, 'home & kitchen', NULL, 4.4, NOW()),
  ('Atomic Habits by James Clear', 'Tiny changes, remarkable results — habit-building bestseller', 16.00, 150, 'books', NULL, 4.8, NOW()),
  ('The Psychology of Money by Morgan Housel', 'Timeless lessons on wealth, greed and happiness', 17.00, 130, 'books', NULL, 4.7, NOW()),
  ('Educated: A Memoir by Tara Westover', 'A memoir of family, education and the struggle for self-invention', 18.00, 95, 'books', NULL, 4.7, NOW());
