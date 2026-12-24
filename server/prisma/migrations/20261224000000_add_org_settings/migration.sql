-- 组织级设置（AI/模型类密钥等）：value 为 AES-256-GCM 密文，owner 写、成员读继承
CREATE TABLE "org_settings" (
  "org_id" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "value" TEXT NOT NULL DEFAULT '',
  "updated_at" TEXT NOT NULL,
  CONSTRAINT "org_settings_pkey" PRIMARY KEY ("org_id", "key"),
  CONSTRAINT "org_settings_org_id_fkey" FOREIGN KEY ("org_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);