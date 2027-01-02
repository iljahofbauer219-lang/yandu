-- 优选通过直入正式仓 ACTIVE（不再经入库处理队列）：
-- 存量 origin='SELECTION' 且 status='PENDING' 的队列行一次性补写/覆盖为正式仓 ACTIVE（保留正式仓既有地区与核心词等非快照字段），
-- 随后清理全部 origin='SELECTION' 队列残留；origin='WAREHOUSE'（抄送货盘）与非 SELECTION 人工退回行保持不动。

WITH src AS (
  SELECT
    q.org_id,
    COALESCE(NULLIF(snap.val->>'warehouseCode', ''), NULLIF(snap.val->>'platformCode', ''), '1688') AS warehouse_code,
    btrim(snap.val->>'sourceUrl') AS source_url,
    q.selection_id,
    q.region,
    snap.val AS snap,
    q.created_at,
    q.updated_at,
    ROW_NUMBER() OVER (
      PARTITION BY
        q.org_id,
        COALESCE(NULLIF(snap.val->>'warehouseCode', ''), NULLIF(snap.val->>'platformCode', ''), '1688'),
        btrim(snap.val->>'sourceUrl')
      ORDER BY q.updated_at DESC, q.id
    ) AS rn
  FROM "inbound_queue_items" q
  CROSS JOIN LATERAL (SELECT CASE WHEN q.snapshot_json IS NULL OR btrim(q.snapshot_json) NOT LIKE '{%' THEN '{}'::jsonb ELSE q.snapshot_json::jsonb END AS val) snap
  WHERE q.origin = 'SELECTION'
    AND q.status = 'PENDING'
    AND COALESCE(snap.val->>'sourceUrl', '') <> ''
), dedup AS (
  SELECT * FROM src WHERE rn = 1
)
INSERT INTO "supply_warehouse_products" (
  "id", "org_id", "warehouse_code", "selection_id", "source_url",
  "product_id", "title", "image_url", "price_text", "supplier_name",
  "category", "subcategory", "tertiary_category", "status", "payload",
  "created_at", "updated_at"
)
SELECT
  'swp_' || md5(d.org_id || ':' || d.warehouse_code || ':' || d.source_url),
  d.org_id,
  d.warehouse_code,
  CASE WHEN EXISTS (SELECT 1 FROM "selection_records" s WHERE s.id = d.selection_id AND s.org_id = d.org_id) THEN NULLIF(d.selection_id, '') ELSE NULL END,
  d.source_url,
  COALESCE(NULLIF(d.snap->>'itemCode', ''), NULLIF(d.snap->>'productId', ''), ''),
  COALESCE(NULLIF(d.snap->>'title', ''), '未命名商品'),
  COALESCE(d.snap->>'imageUrl', ''),
  COALESCE(d.snap->>'priceText', ''),
  COALESCE(d.snap->>'supplierName', ''),
  COALESCE(NULLIF(d.snap->>'category', ''), '未分类'),
  COALESCE(NULLIF(d.snap->>'subcategory', ''), '待人工分类'),
  COALESCE(NULLIF(d.snap->>'tertiaryCategory', ''), '待细分'),
  'ACTIVE',
  d.snap || jsonb_build_object(
    'warehouseCode', d.warehouse_code,
    'selectionId', d.selection_id,
    'sourceUrl', d.source_url,
    'productId', COALESCE(NULLIF(d.snap->>'itemCode', ''), NULLIF(d.snap->>'productId', ''), ''),
    'status', 'ACTIVE',
    'region', COALESCE(NULLIF(d.region, ''), NULLIF(d.snap->>'region', ''), CASE WHEN d.warehouse_code = 'GIGACLOUD' THEN '美国货盘' ELSE '' END)
  ),
  d.created_at,
  d.updated_at
FROM dedup d
ON CONFLICT ("org_id", "warehouse_code", "source_url") DO UPDATE SET
  "selection_id" = EXCLUDED."selection_id",
  "product_id" = EXCLUDED."product_id",
  "title" = EXCLUDED."title",
  "image_url" = EXCLUDED."image_url",
  "price_text" = EXCLUDED."price_text",
  "supplier_name" = EXCLUDED."supplier_name",
  "category" = EXCLUDED."category",
  "subcategory" = EXCLUDED."subcategory",
  "tertiary_category" = EXCLUDED."tertiary_category",
  "status" = 'ACTIVE',
  "payload" = "supply_warehouse_products"."payload" || EXCLUDED."payload" || jsonb_build_object(
    'region', COALESCE(NULLIF("supply_warehouse_products"."payload"->>'region', ''), EXCLUDED."payload"->>'region', '')
  ),
  "updated_at" = EXCLUDED."updated_at";

DELETE FROM "inbound_queue_items" WHERE "origin" = 'SELECTION';
