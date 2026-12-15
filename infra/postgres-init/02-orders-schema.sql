
CREATE DATABASE quickbite_orders;
\connect quickbite_orders

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE restaurants (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    owner_id        UUID NOT NULL,
    name            VARCHAR(200) NOT NULL,
    description     TEXT,
    cuisine_type    VARCHAR(100),
    restaurant_type VARCHAR(20) NOT NULL DEFAULT 'RESTAURANT' CHECK (restaurant_type IN ('RESTAURANT', 'CLOUD_KITCHEN')),
    address_line    VARCHAR(255) NOT NULL,
    city            VARCHAR(100) NOT NULL,
    pincode         VARCHAR(10) NOT NULL,
    latitude        DOUBLE PRECISION,
    longitude       DOUBLE PRECISION,
    is_24_7         BOOLEAN NOT NULL DEFAULT false,
    opening_time    TIME,
    closing_time    TIME,
    is_open         BOOLEAN NOT NULL DEFAULT true,
    is_active       BOOLEAN NOT NULL DEFAULT true,
    admin_suspended BOOLEAN NOT NULL DEFAULT false,
    image_url VARCHAR(500),
    created_at      TIMESTAMP NOT NULL DEFAULT now(),
    updated_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_restaurants_owner_id ON restaurants(owner_id);

CREATE TABLE menu_items (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id   UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name            VARCHAR(200) NOT NULL,
    description     TEXT,
    price           NUMERIC(10,2) NOT NULL,
    category        VARCHAR(100),
    is_veg          BOOLEAN NOT NULL DEFAULT true,
    is_available    BOOLEAN NOT NULL DEFAULT true,
    stock_quantity  INTEGER,
    is_stock_unlimited BOOLEAN NOT NULL DEFAULT true,
    image_url       VARCHAR(500),
    created_at      TIMESTAMP NOT NULL DEFAULT now(),
    updated_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_menu_items_restaurant_id ON menu_items(restaurant_id);

CREATE TABLE item_variants (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    menu_item_id    UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
    name            VARCHAR(100) NOT NULL,
    price           NUMERIC(10,2) NOT NULL,
    is_default      BOOLEAN NOT NULL DEFAULT false,
    created_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_item_variants_menu_item_id ON item_variants(menu_item_id);

CREATE TABLE item_addons (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    restaurant_id   UUID NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
    name            VARCHAR(100) NOT NULL,
    price           NUMERIC(10,2) NOT NULL DEFAULT 0,
    is_available BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_item_addons_restaurant_id ON item_addons(restaurant_id);

CREATE TABLE menu_item_addons (
    menu_item_id UUID NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
    addon_id     UUID NOT NULL REFERENCES item_addons(id) ON DELETE CASCADE,
    PRIMARY KEY (menu_item_id, addon_id)
);

CREATE TABLE orders (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id         UUID NOT NULL,
    restaurant_id       UUID NOT NULL REFERENCES restaurants(id),
    delivery_address_id UUID,
    status              VARCHAR(30) NOT NULL DEFAULT 'PENDING' CHECK (status IN (
    				'PENDING', 'PAYMENT_PROCESSING', 'CONFIRMED', 'ACCEPTED',
    				'PREPARING', 'READY_FOR_PICKUP', 'OUT_FOR_DELIVERY',
    				'DELIVERED', 'CANCELLED', 'PAYMENT_FAILED'
				)),
    subtotal            NUMERIC(10,2) NOT NULL,
    tax_amount          NUMERIC(10,2) NOT NULL DEFAULT 0,
    delivery_latitude    DOUBLE PRECISION,
    delivery_longitude   DOUBLE PRECISION,
    delivery_distance_km NUMERIC(6,2),
    delivery_fee        NUMERIC(10,2) NOT NULL DEFAULT 0,
    total_amount        NUMERIC(10,2) NOT NULL,
    cancellation_reason VARCHAR(255),
    delivery_partner_id UUID,
    placed_at           TIMESTAMP NOT NULL DEFAULT now(),
    updated_at          TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_orders_customer_id ON orders(customer_id);
CREATE INDEX idx_orders_restaurant_id ON orders(restaurant_id);
CREATE INDEX idx_orders_status ON orders(status);

CREATE TABLE order_items (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id            UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    menu_item_id        UUID NOT NULL REFERENCES menu_items(id),
    item_name           VARCHAR(200) NOT NULL,
    variant_name        VARCHAR(100),
    quantity            INTEGER NOT NULL CHECK (quantity > 0),
    special_instructions VARCHAR(255),
    unit_price          NUMERIC(10,2) NOT NULL,
    addons_total         NUMERIC(10,2) NOT NULL DEFAULT 0,
    line_total           NUMERIC(10,2) NOT NULL
);
CREATE INDEX idx_order_items_order_id ON order_items(order_id);

CREATE TABLE order_item_addons (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_item_id       UUID NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
    addon_name           VARCHAR(100) NOT NULL,
    addon_price           NUMERIC(10,2) NOT NULL
);
CREATE INDEX idx_order_item_addons_order_item_id ON order_item_addons(order_item_id);


CREATE TABLE carts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id     UUID NOT NULL UNIQUE,
    restaurant_id   UUID NOT NULL REFERENCES restaurants(id),
    processing 	    BOOLEAN NOT NULL DEFAULT false,
    created_at      TIMESTAMP NOT NULL DEFAULT now(),
    updated_at      TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE cart_items (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cart_id         UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
    menu_item_id    UUID NOT NULL REFERENCES menu_items(id),
    variant_id      UUID REFERENCES item_variants(id),
    quantity        INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    special_instructions VARCHAR(255),
    added_at        TIMESTAMP NOT NULL DEFAULT now()
);
CREATE INDEX idx_cart_items_cart_id ON cart_items(cart_id);

CREATE TABLE cart_item_addons (
    cart_item_id    UUID NOT NULL REFERENCES cart_items(id) ON DELETE CASCADE,
    addon_id        UUID NOT NULL REFERENCES item_addons(id),
    PRIMARY KEY (cart_item_id, addon_id)
);


