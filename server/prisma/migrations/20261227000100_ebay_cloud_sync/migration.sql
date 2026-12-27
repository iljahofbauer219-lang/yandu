-- eBay 跨机云同步底座：店铺稳定身份 external_store_key、非破坏归并 merged_into_store_id、本地产品互斥与扩展字段、标题阶段草稿与列表级采纳/假设状态
ALTER TABLE "ebay_stores" ADD COLUMN "external_store_key" TEXT;
ALTER TABLE "ebay_stores" ADD COLUMN "merged_into_store_id" TEXT;

CREATE UNIQUE INDEX "ebay_stores_org_id_external_store_key_key" ON "ebay_stores"("org_id", "external_store_key");
CREATE INDEX "ebay_stores_org_id_merged_into_store_id_idx" ON "ebay_stores"("org_id", "merged_into_store_id");

ALTER TABLE "ebay_local_products" ADD COLUMN "stage_removed_at" TEXT NOT NULL DEFAULT '';
ALTER TABLE "ebay_local_products" ADD COLUMN "extras" JSONB;

CREATE INDEX "ebay_local_products_store_id_stage_removed_at_idx" ON "ebay_local_products"("store_id", "stage_removed_at");

CREATE TABLE "ebay_title_stage_drafts" (
  "id" TEXT NOT NULL,
  "org_id" TEXT NOT NULL,
  "store_id" TEXT NOT NULL,
  "listing_id" TEXT NOT NULL,
  "source" TEXT NOT NULL,
  "fingerprint" TEXT NOT NULL DEFAULT '',
  "selected_title" TEXT NOT NULL DEFAULT '',
  "payload" JSONB NOT NULL,
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL,
  CONSTRAINT "ebay_title_stage_drafts_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ebay_title_stage_drafts_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "ebay_title_stage_drafts_store_id_listing_id_source_key" ON "ebay_title_stage_drafts"("store_id", "listing_id", "source");
CREATE INDEX "ebay_title_stage_drafts_org_id_store_id_idx" ON "ebay_title_stage_drafts"("org_id", "store_id");

CREATE TABLE "ebay_listing_sync_states" (
  "id" TEXT NOT NULL,
  "org_id" TEXT NOT NULL,
  "store_id" TEXT NOT NULL,
  "listing_id" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "updated_at" TEXT NOT NULL,
  CONSTRAINT "ebay_listing_sync_states_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ebay_listing_sync_states_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "ebay_listing_sync_states_store_id_listing_id_key" ON "ebay_listing_sync_states"("store_id", "listing_id");
CREATE INDEX "ebay_listing_sync_states_org_id_store_id_idx" ON "ebay_listing_sync_states"("org_id", "store_id");
