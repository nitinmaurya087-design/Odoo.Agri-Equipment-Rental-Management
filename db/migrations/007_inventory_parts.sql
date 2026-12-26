-- KrishiFleet OS — Migration 007: Dedicated Inventory Parts Catalog
-- Avoids colliding with legacy maintenance usage table `spare_parts` from migration 001.
-- 100% additive & idempotent. Never drops or alters existing data.

CREATE TABLE IF NOT EXISTS inventory_parts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  part_code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  compatible_equipment TEXT,
  quantity_on_hand INT NOT NULL DEFAULT 0 CHECK (quantity_on_hand >= 0),
  reorder_threshold INT NOT NULL DEFAULT 5 CHECK (reorder_threshold >= 0),
  unit_cost NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (unit_cost >= 0),
  supplier_name TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS inventory_part_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  part_id UUID NOT NULL REFERENCES inventory_parts(id) ON DELETE CASCADE,
  maintenance_task_id UUID REFERENCES maintenance_tasks(id) ON DELETE SET NULL,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('purchase', 'maintenance_use', 'adjustment', 'return')),
  quantity_delta INT NOT NULL,
  unit_cost NUMERIC(12,2),
  notes TEXT,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inventory_part_movements_part ON inventory_part_movements (part_id, created_at DESC);
