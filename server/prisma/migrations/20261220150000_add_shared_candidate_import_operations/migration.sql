CREATE TABLE "shared_candidate_import_operations" (
  "org_id" TEXT NOT NULL,
  "operation_id" TEXT NOT NULL,
  "request_fingerprint" TEXT NOT NULL,
  "response" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completed_at" TIMESTAMP(3),
  CONSTRAINT "shared_candidate_import_operations_pkey" PRIMARY KEY ("org_id", "operation_id")
);

ALTER TABLE "shared_candidate_import_operations"
  ADD CONSTRAINT "shared_candidate_import_operations_org_id_fkey"
  FOREIGN KEY ("org_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
