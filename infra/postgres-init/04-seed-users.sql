\connect quickbite_users

-- Demo accounts. pgcrypto's bcrypt hash ($2a$) is accepted by Spring's BCryptPasswordEncoder.
-- CHANGE THESE PASSWORDS before any public deployment.
INSERT INTO users (id, email, password_hash, full_name, phone, role) VALUES
  ('00000000-0000-4000-8000-000000000001', 'admin@example.com',    crypt('Admin@12345', gen_salt('bf', 10)), 'QuickBite Admin', '9000000001', 'ADMIN'),
  ('00000000-0000-4000-8000-000000000002', 'customer@example.com', crypt('Demo@12345',  gen_salt('bf', 10)), 'Demo Customer',   '9000000002', 'CUSTOMER'),
  ('00000000-0000-4000-8000-000000000003', 'owner@example.com',    crypt('Demo@12345',  gen_salt('bf', 10)), 'Demo Owner',      '9000000003', 'RESTAURANT_OWNER'),
  ('00000000-0000-4000-8000-000000000004', 'rider@example.com',    crypt('Demo@12345',  gen_salt('bf', 10)), 'Demo Rider',      '9000000004', 'DELIVERY_PARTNER');

INSERT INTO customer_profile (user_id) VALUES ('00000000-0000-4000-8000-000000000002');

INSERT INTO restaurant_owner_profile (user_id, business_name, verification_status)
VALUES ('00000000-0000-4000-8000-000000000003', 'Demo Kitchen', 'APPROVED');

INSERT INTO delivery_partner_profile (user_id, vehicle_type, vehicle_number, verification_status)
VALUES ('00000000-0000-4000-8000-000000000004', 'Bike', 'GJ05AB1234', 'APPROVED');

INSERT INTO addresses (user_id, label, address_line, landmark, city, pincode, latitude, longitude, is_default)
VALUES ('00000000-0000-4000-8000-000000000002', 'HOME', '12 Demo Society, Adajan', 'Near the circle', 'Surat', '395009', 21.1702, 72.8311, true);