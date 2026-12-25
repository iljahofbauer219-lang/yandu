-- CreateIndex
CREATE UNIQUE INDEX "orders_one_pending_per_user_plan" ON "orders" ("userId", "planId") WHERE "status" = 'PENDING';
