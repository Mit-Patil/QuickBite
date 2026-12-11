CREATE DATABASE quickbite_delivery;
\connect quickbite_delivery

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE deliveries (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id           UUID NOT NULL UNIQUE,
    partner_id         UUID NOT NULL,
    restaurant_id      UUID NOT NULL,
    restaurant_name    VARCHAR(200),
    status             VARCHAR(20) NOT NULL DEFAULT 'ASSIGNED'
                       CHECK (status IN ('ASSIGNED', 'PICKED_UP', 'DELIVERED', 'CANCELLED')),
    order_status VARCHAR(20) NOT NULL DEFAULT 'ACCEPTED',
    pickup_distance_km NUMERIC(6,2),
    delivery_fee       NUMERIC(10,2),
    earning            NUMERIC(10,2),
    assigned_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    picked_up_at       TIMESTAMPTZ,
    delivered_at       TIMESTAMPTZ,
    cancelled_at       TIMESTAMPTZ
);
CREATE INDEX idx_deliveries_partner_delivered ON deliveries(partner_id, delivered_at DESC);
CREATE INDEX idx_deliveries_delivered_at ON deliveries(delivered_at);

CREATE TABLE partner_snapshots (
    taken_at TIMESTAMPTZ PRIMARY KEY,
    online   INTEGER NOT NULL,
    busy     INTEGER NOT NULL
);


CREATE TABLE offer_outcomes (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id        UUID NOT NULL,
    partner_id      UUID NOT NULL,
    outcome         VARCHAR(12) NOT NULL CHECK (outcome IN ('ACCEPTED', 'DECLINED', 'TIMED_OUT')),
    restaurant_name VARCHAR(200),
    distance_km     NUMERIC(6,2),
    resolved_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (order_id, partner_id)
);
CREATE INDEX idx_offer_outcomes_partner_resolved ON offer_outcomes(partner_id, resolved_at DESC);
CREATE INDEX idx_offer_outcomes_resolved ON offer_outcomes(resolved_at);

