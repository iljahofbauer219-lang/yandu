-- 本 APP 上架台账（跨机共享）：按 (store_id, item_id) 唯一幂等 upsert，独立于 listings 全量替换与清理
CREATE TABLE "ebay_app_upload_ledger" (
  "id" TEXT NOT NULL,
  "org_id" TEXT NOT NULL,
  "store_id" TEXT NOT NULL,
  "marketplace_id" TEXT NOT NULL DEFAULT 'EBAY_US',
  "item_id" TEXT NOT NULL,
  "sku" TEXT NOT NULL DEFAULT '',
  "local_product_id" TEXT NOT NULL DEFAULT '',
  "draft_id" TEXT NOT NULL DEFAULT '',
  "login_username" TEXT NOT NULL DEFAULT '',
  "source_user_id" TEXT NOT NULL DEFAULT '',
  "created_at" TEXT NOT NULL,
  "updated_at" TEXT NOT NULL,
  CONSTRAINT "ebay_app_upload_ledger_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ebay_app_upload_ledger_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "ebay_app_upload_ledger_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "ebay_stores"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "ebay_app_upload_ledger_store_id_item_id_key" ON "ebay_app_upload_ledger"("store_id", "item_id");
CREATE INDEX "ebay_app_upload_ledger_store_id_sku_idx" ON "ebay_app_upload_ledger"("store_id", "sku");
CREATE INDEX "ebay_app_upload_ledger_org_id_idx" ON "ebay_app_upload_ledger"("org_id");
