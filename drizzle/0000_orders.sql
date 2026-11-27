CREATE TABLE orders (
  request_id TEXT PRIMARY KEY NOT NULL,
  order_id TEXT UNIQUE NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 99),
  unit_price INTEGER NOT NULL,
  delivery_fee INTEGER NOT NULL,
  total INTEGER NOT NULL,
  area TEXT NOT NULL,
  address TEXT NOT NULL,
  phone TEXT NOT NULL,
  payment TEXT NOT NULL CHECK (payment = 'cod'),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
