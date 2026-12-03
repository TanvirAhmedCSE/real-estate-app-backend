CREATE TABLE IF NOT EXISTS units (
    odoo_id     INTEGER PRIMARY KEY,
    name        TEXT NOT NULL,
    project     TEXT,
    building    TEXT,
    unit_type   TEXT,
    floor       TEXT,
    size        NUMERIC,
    size_unit   TEXT,
    price       NUMERIC,
    state       TEXT NOT NULL DEFAULT 'available'
                CHECK (state IN ('available', 'booked', 'sold')),
    active      BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS booking_requests (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    unit_odoo_id            INTEGER NOT NULL REFERENCES units(odoo_id) ON DELETE CASCADE,
    customer_name           TEXT NOT NULL,
    customer_email          TEXT NOT NULL,
    customer_phone          TEXT,
    -- the logged-in (Odoo) account that sent the request; Neon only, never synced to Odoo
    customer_account_name   TEXT,
    customer_account_email  TEXT,
    status                  TEXT NOT NULL DEFAULT 'pending'
                            CHECK (status IN ('pending', 'converted', 'cancelled')),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_requests_unit ON booking_requests (unit_odoo_id);
CREATE INDEX IF NOT EXISTS idx_requests_updated ON booking_requests (updated_at);
CREATE INDEX IF NOT EXISTS idx_requests_account ON booking_requests (customer_account_email);

CREATE TABLE IF NOT EXISTS unit_images (
    id            SERIAL PRIMARY KEY,
    unit_odoo_id  INTEGER NOT NULL REFERENCES units(odoo_id) ON DELETE CASCADE,
    public_id     TEXT NOT NULL,
    url           TEXT NOT NULL,
    position      INTEGER NOT NULL DEFAULT 0,
    UNIQUE (unit_odoo_id, public_id)
);

CREATE INDEX IF NOT EXISTS idx_unit_images_unit ON unit_images (unit_odoo_id, position);

-- Accounts live in Odoo now. A favourite belongs to the Odoo login (email) from the JWT.
CREATE TABLE IF NOT EXISTS favorites (
    customer_account_email  TEXT NOT NULL,
    customer_account_name   TEXT,
    unit_odoo_id            INTEGER NOT NULL REFERENCES units(odoo_id) ON DELETE CASCADE,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (customer_account_email, unit_odoo_id)
);