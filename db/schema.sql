-- =============================================
-- BIKE RENTAL SYSTEM - PostgreSQL Schema
-- =============================================

-- Create database (run separately if needed)
-- CREATE DATABASE bike_rental;

-- Cities table
CREATE TABLE IF NOT EXISTS cities (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Bike categories
CREATE TABLE IF NOT EXISTS bike_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    icon VARCHAR(50)
);

-- Bikes table
CREATE TABLE IF NOT EXISTS bikes (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    category_id INTEGER REFERENCES bike_categories(id),
    city_id INTEGER REFERENCES cities(id),
    price_per_hour DECIMAL(10, 2) NOT NULL,
    status VARCHAR(20) DEFAULT 'available' CHECK (status IN ('available', 'rented', 'maintenance')),
    image_url VARCHAR(255),
    description TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Bookings table
CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    booking_code VARCHAR(20) UNIQUE NOT NULL,
    bike_id INTEGER REFERENCES bikes(id),
    customer_name VARCHAR(150) NOT NULL,
    customer_phone VARCHAR(15) NOT NULL,
    city_id INTEGER REFERENCES cities(id),
    start_time TIMESTAMP,
    end_time TIMESTAMP,
    total_hours DECIMAL(10, 2),
    total_amount DECIMAL(10, 2),
    status VARCHAR(20) DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'active', 'completed', 'cancelled')),
    created_at TIMESTAMP DEFAULT NOW()
);

-- =============================================
-- SEED DATA
-- =============================================

-- Insert cities
INSERT INTO cities (name, state) VALUES
('Mumbai', 'Maharashtra'),
('Delhi', 'Delhi'),
('Bengaluru', 'Karnataka'),
('Hyderabad', 'Telangana'),
('Chennai', 'Tamil Nadu'),
('Pune', 'Maharashtra'),
('Jaipur', 'Rajasthan'),
('Ahmedabad', 'Gujarat'),
('Kolkata', 'West Bengal'),
('Goa', 'Goa'),
('Chandigarh', 'Punjab'),
('Mysuru', 'Karnataka'),
('Kochi', 'Kerala'),
('Manali', 'Himachal Pradesh'),
('Rishikesh', 'Uttarakhand')
ON CONFLICT DO NOTHING;

-- Insert bike categories
INSERT INTO bike_categories (name, description, icon) VALUES
('Scooter', 'Perfect for city commuting, easy to ride', 'scooter'),
('Normal Bike', 'Classic motorcycles for everyday use', 'bike'),
('Mountain Bike', 'Built for rough terrain and adventure', 'mountain')
ON CONFLICT DO NOTHING;

-- Insert bikes for Mumbai (city_id=1)
INSERT INTO bikes (name, category_id, city_id, price_per_hour, status, description) VALUES
('Honda Activa 6G', 1, 1, 80.00, 'available', 'Most popular scooter in India, smooth ride'),
('TVS Jupiter', 1, 1, 75.00, 'available', 'Comfortable scooter with great mileage'),
('Suzuki Access 125', 1, 1, 85.00, 'rented', 'Premium scooter with stylish looks'),
('Hero Splendor Plus', 2, 1, 60.00, 'available', 'India''s most sold bike, reliable and fuel-efficient'),
('Bajaj Pulsar 150', 2, 1, 90.00, 'available', 'Sporty bike with good performance'),
('Royal Enfield Classic 350', 2, 1, 150.00, 'rented', 'The iconic thumper experience'),
('Hero XPulse 200', 3, 1, 130.00, 'available', 'Adventure bike for off-road trails'),
('Royal Enfield Himalayan', 3, 1, 200.00, 'available', 'Built for the mountains, perfect for adventure'),
('KTM Duke 390', 3, 1, 180.00, 'rented', 'High performance adventure machine');

-- Insert bikes for Delhi (city_id=2)
INSERT INTO bikes (name, category_id, city_id, price_per_hour, status, description) VALUES
('Honda Dio', 1, 2, 70.00, 'available', 'Sporty scooter for city streets'),
('Yamaha Fascino 125', 1, 2, 80.00, 'available', 'Stylish scooter with premium features'),
('TVS NTORQ 125', 1, 2, 90.00, 'available', 'Sport scooter with bluetooth connectivity'),
('Honda Shine 125', 2, 2, 65.00, 'rented', 'Reliable commuter with smooth engine'),
('Yamaha FZ-S V3', 2, 2, 100.00, 'available', 'Street fighter style, aggressive looks'),
('Bajaj Avenger 220', 2, 2, 120.00, 'available', 'Cruiser style, perfect for long rides'),
('Royal Enfield Himalayan', 3, 2, 200.00, 'rented', 'The ultimate adventure tourer'),
('Hero XPulse 200 4V', 3, 2, 140.00, 'available', 'Enhanced adventure capability'),
('Yezdi Adventure', 3, 2, 160.00, 'available', 'Modern adventure touring bike');

-- Insert bikes for Bengaluru (city_id=3)
INSERT INTO bikes (name, category_id, city_id, price_per_hour, status, description) VALUES
('Honda Activa 125', 1, 3, 85.00, 'available', 'Premium activa variant, BS6 engine'),
('Ola S1 Pro', 1, 3, 100.00, 'available', 'Electric scooter, eco-friendly ride'),
('Ather 450X', 1, 3, 110.00, 'rented', 'Smart electric scooter with touchscreen'),
('Bajaj CT100', 2, 3, 50.00, 'available', 'Budget-friendly daily commuter'),
('TVS Apache RTR 160', 2, 3, 95.00, 'available', 'Racing DNA, sporty performance'),
('Royal Enfield Meteor 350', 2, 3, 160.00, 'available', 'Modern cruiser with retro charm'),
('KTM 390 Adventure', 3, 3, 220.00, 'available', 'Premium adventure touring machine'),
('Suzuki V-Strom 650', 3, 3, 280.00, 'rented', 'Mid-size adventure tourer'),
('Hero XPulse 200', 3, 3, 130.00, 'available', 'Versatile dual-sport adventure bike');

-- Insert bikes for Goa (city_id=10)
INSERT INTO bikes (name, category_id, city_id, price_per_hour, status, description) VALUES
('Honda Activa 6G', 1, 10, 90.00, 'available', 'Perfect for exploring Goa beaches'),
('TVS NTORQ 125', 1, 10, 100.00, 'available', 'Beach cruiser scooter'),
('Suzuki Burgman 125', 1, 10, 110.00, 'rented', 'Maxi scooter comfort for long rides'),
('Royal Enfield Classic 350', 2, 10, 160.00, 'available', 'Classic ride for Goa coastal roads'),
('Honda CB300R', 2, 10, 140.00, 'available', 'Neo-retro naked motorcycle'),
('Bajaj Dominar 400', 2, 10, 170.00, 'available', 'Power tourer for highway bliss'),
('Royal Enfield Himalayan', 3, 10, 220.00, 'available', 'Off-road capable adventure bike'),
('Hero XPulse 200', 3, 10, 140.00, 'rented', 'Dual sport for beach and trail'),
('Yezdi Scrambler', 3, 10, 180.00, 'available', 'Retro scrambler style adventure');

-- Insert bikes for Manali (city_id=14)
INSERT INTO bikes (name, category_id, city_id, price_per_hour, status, description) VALUES
('Honda Activa 6G', 1, 14, 80.00, 'available', 'City rides around Manali'),
('TVS Jupiter', 1, 14, 75.00, 'rented', 'Comfortable town scooter'),
('Hero Splendor Plus', 2, 14, 65.00, 'available', 'Reliable bike for local travel'),
('Bajaj Pulsar 220', 2, 14, 110.00, 'available', 'Highway capable sport bike'),
('Royal Enfield Classic 350', 2, 14, 170.00, 'rented', 'Classic mountain ride'),
('Royal Enfield Himalayan', 3, 14, 230.00, 'available', 'Born for the Himalayas'),
('KTM Duke 390', 3, 14, 200.00, 'available', 'Spirited mountain climber'),
('Yezdi Adventure', 3, 14, 170.00, 'available', 'High altitude adventure bike'),
('Hero XPulse 200 4V', 3, 14, 150.00, 'rented', 'Trail-ready adventure motorcycle');

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_bikes_city ON bikes(city_id);
CREATE INDEX IF NOT EXISTS idx_bikes_category ON bikes(category_id);
CREATE INDEX IF NOT EXISTS idx_bikes_status ON bikes(status);
CREATE INDEX IF NOT EXISTS idx_bookings_code ON bookings(booking_code);
CREATE INDEX IF NOT EXISTS idx_bookings_bike ON bookings(bike_id);
