CREATE TABLE "inbound_queue_items" (
  "id" TEXT NOT NULL,
  "org_id" TEXT NOT NULL,
  "origin" TEXT NOT NULL,
  "source_id" TEXT NOT NULL,
  "selection_id" TEXT NOT NULL DEFAULT '',
  "warehouse_product_id" TEXT,
  "region" TEXT NOT NULL DEFAULT '',
  "status" TEXT NOT NULL DEFAULT 'PENDING',
  "snapshot_json" TEXT NOT NULL DEFAULT '{}',
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL,
  "confirmed_at" TEXT,
  CONSTRAINT "inbound_queue_items_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "inbound_queue_items_org_id_origin_source_id_key" ON "inbound_queue_items"("org_id", "origin", "source_id");
CREATE INDEX "inbound_queue_items_org_id_status_updated_at_idx" ON "inbound_queue_items"("org_id", "status", "updated_at" DESC);

ALTER TABLE "inbound_queue_items"
  ADD CONSTRAINT "inbound_queue_items_org_id_fkey"
  FOREIGN KEY ("org_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;