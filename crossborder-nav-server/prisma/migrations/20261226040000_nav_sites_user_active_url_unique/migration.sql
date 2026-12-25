-- CreateIndex
CREATE UNIQUE INDEX "nav_sites_user_active_url_key" ON "nav_sites" ("categoryId", "url") WHERE "origin" = 'USER' AND "status" IN ('PENDING', 'APPROVED');
