\connect quickbite_users

-- Enables UUID generation function (gen_random_uuid())
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    full_name       VARCHAR(150) NOT NULL,
    phone           VARCHAR(20),
    role            VARCHAR(30) NOT NULL CHECK (role IN ('CUSTOMER', 'RESTAURANT_OWNER', 'DELIVERY_PARTNER', 'ADMIN')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMP NOT NULL DEFAULT now(),
    updated_at      TIMESTAMP NOT NULL DEFAULT now()
);

-- Speeds up login lookups (WHERE email = ?)
CREATE INDEX idx_users_email ON users(email);


CREATE TABLE customer_profile (
    user_id         UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    gender          VARCHAR(20) CHECK (gender IN ('MALE', 'FEMALE', 'OTHER', 'PREFER_NOT_TO_SAY')),
    date_of_birth   DATE,
    profile_pic_url VARCHAR(500),
    created_at      TIMESTAMP NOT NULL DEFAULT now(),
    updated_at      TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE addresses (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    label           VARCHAR(20) NOT NULL DEFAULT 'HOME' CHECK (label IN ('HOME', 'WORK', 'OTHER')),
    address_line    VARCHAR(255) NOT NULL,
    landmark        VARCHAR(255),
    city            VARCHAR(100) NOT NULL,
    pincode         VARCHAR(10) NOT NULL,
    latitude        DOUBLE PRECISION,
    longitude       DOUBLE PRECISION,
    is_default      BOOLEAN NOT NULL DEFAULT false,
    created_at      TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX idx_addresses_user_id ON addresses(user_id);

CREATE TABLE delivery_partner_profile (
    user_id             UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    vehicle_type        VARCHAR(30),
    vehicle_number      VARCHAR(20),
    profile_pic_url      VARCHAR(500),
    verification_status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'APPROVED', 'REJECTED')),
    is_available        BOOLEAN NOT NULL DEFAULT false,
    current_lat         DOUBLE PRECISION,
    current_lng         DOUBLE PRECISION,
    created_at          TIMESTAMP NOT NULL DEFAULT now(),
    updated_at          TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX idx_delivery_partner_available ON delivery_partner_profile(is_available);

CREATE TABLE restaurant_owner_profile (
    user_id             UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    business_name       VARCHAR(200) NOT NULL,
    logo_url            VARCHAR(500),
    verification_status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'APPROVED', 'REJECTED')),
    created_at          TIMESTAMP NOT NULL DEFAULT now(),
    updated_at          TIMESTAMP NOT NULL DEFAULT now()
);

