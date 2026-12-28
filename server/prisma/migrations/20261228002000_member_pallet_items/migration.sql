CREATE TABLE "member_pallet_items" (
  "id" TEXT NOT NULL,
  "org_id" TEXT NOT NULL,
  "user_id" TEXT NOT NULL,
  "warehouse_product_id" TEXT NOT NULL,
  "added_at" TEXT NOT NULL,
  CONSTRAINT "member_pallet_items_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "member_pallet_items_org_id_user_id_warehouse_product_id_key" ON "member_pallet_items"("org_id", "user_id", "warehouse_product_id");
CREATE INDEX "member_pallet_items_org_id_user_id_added_at_idx" ON "member_pallet_items"("org_id", "user_id", "added_at" DESC);

ALTER TABLE "member_pallet_items"
  ADD CONSTRAINT "member_pallet_items_org_id_fkey"
  FOREIGN KEY ("org_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "member_pallet_items"
  ADD CONSTRAINT "member_pallet_items_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "member_pallet_items"
  ADD CONSTRAINT "member_pallet_items_warehouse_product_id_fkey"
  FOREIGN KEY ("warehouse_product_id") REFERENCES "supply_warehouse_products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
