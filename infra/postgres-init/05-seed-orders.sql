\connect quickbite_orders

-- Owner id matches the demo owner in 04-seed-users.sql. Always open, so the demo never hits closing time.
INSERT INTO restaurants (id, owner_id, name, description, cuisine_type, address_line, city, pincode, latitude, longitude, is_24_7)
VALUES ('10000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000003',
        'Demo Kitchen', 'North and South Indian favourites', 'Indian', '21 Demo Street, Athwa', 'Surat', '395001',
        21.1750, 72.8200, true);

INSERT INTO menu_items (restaurant_id, name, description, price, category, is_veg) VALUES
  ('10000000-0000-4000-8000-000000000001', 'Paneer Tikka', 'Char-grilled cottage cheese with spices', 180.00, 'Starters',    true),
  ('10000000-0000-4000-8000-000000000001', 'Veg Biryani',  'Fragrant rice with vegetables',          220.00, 'Main course', true),
  ('10000000-0000-4000-8000-000000000001', 'Masala Dosa',  'Crisp dosa with potato filling',         120.00, 'South Indian', true),
  ('10000000-0000-4000-8000-000000000001', 'Cold Coffee',  'Chilled coffee with ice cream',           90.00, 'Beverages',   true);