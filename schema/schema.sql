-- CP Test Analytics Demo - Sanitized PostgreSQL-style schema
-- All names and fields are public-safe and synthetic.

CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) NOT NULL UNIQUE,
    description TEXT
);

CREATE TABLE machine_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) NOT NULL UNIQUE,
    vendor_label VARCHAR(50) NOT NULL
);

CREATE TABLE test_item_mappings (
    id SERIAL PRIMARY KEY,
    product_id INT NOT NULL REFERENCES products(id),
    machine_type_id INT NOT NULL REFERENCES machine_types(id),
    raw_column VARCHAR(100) NOT NULL,
    standard_item VARCHAR(50) NOT NULL,
    unit VARCHAR(20) NOT NULL,
    UNIQUE (product_id, machine_type_id, raw_column)
);

CREATE TABLE lot_runs (
    id SERIAL PRIMARY KEY,
    product_id INT NOT NULL REFERENCES products(id),
    machine_type_id INT NOT NULL REFERENCES machine_types(id),
    lot_id VARCHAR(80) NOT NULL,
    wafer_id VARCHAR(50) NOT NULL,
    test_time TIMESTAMPTZ NOT NULL,
    source_filename VARCHAR(200) NOT NULL,
    UNIQUE (lot_id, wafer_id, machine_type_id)
);

CREATE INDEX idx_lot_runs_test_time ON lot_runs(test_time);

CREATE TABLE measurements (
    id BIGSERIAL PRIMARY KEY,
    lot_run_id INT NOT NULL REFERENCES lot_runs(id),
    dut_no INT NOT NULL,
    site_no INT NOT NULL,
    x INT,
    y INT,
    test_item VARCHAR(50) NOT NULL,
    measured_value DOUBLE PRECISION NOT NULL,
    unit VARCHAR(20) NOT NULL,
    pass_fail BOOLEAN NOT NULL
);

CREATE INDEX idx_measurements_lot_run ON measurements(lot_run_id);
CREATE INDEX idx_measurements_item ON measurements(test_item);
CREATE INDEX idx_measurements_xy ON measurements(x, y);
CREATE INDEX idx_measurements_pass_fail ON measurements(pass_fail);

CREATE TABLE spec_versions (
    id SERIAL PRIMARY KEY,
    product_id INT NOT NULL REFERENCES products(id),
    spec_version VARCHAR(50) NOT NULL,
    effective_date DATE,
    source_label VARCHAR(200) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE (product_id, spec_version)
);

CREATE TABLE spec_items (
    id SERIAL PRIMARY KEY,
    spec_version_id INT NOT NULL REFERENCES spec_versions(id) ON DELETE CASCADE,
    test_item VARCHAR(50) NOT NULL,
    condition TEXT,
    min_value DOUBLE PRECISION,
    max_value DOUBLE PRECISION,
    unit VARCHAR(20) NOT NULL
);

CREATE INDEX idx_spec_items_version ON spec_items(spec_version_id);
CREATE INDEX idx_spec_items_item ON spec_items(test_item);
