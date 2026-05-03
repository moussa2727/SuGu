/*
  Warnings:

  - You are about to alter the column `reason` on the `product_status_logs` table. The data in that column could be lost. The data in that column will be cast from `Text` to `VarChar(500)`.
  - You are about to drop the `payments` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "payments" DROP CONSTRAINT "payments_order_id_fkey";

-- DropIndex
DROP INDEX "products_manager_profile_id_is_active_idx";

-- AlterTable
ALTER TABLE "product_status_logs" ALTER COLUMN "reason" DROP NOT NULL,
ALTER COLUMN "reason" SET DATA TYPE VARCHAR(500);

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "category_path" TEXT;

-- DropTable
DROP TABLE "payments";

-- DropEnum
DROP TYPE "PaymentMethod";

-- DropEnum
DROP TYPE "PaymentProvider";

-- CreateTable
CREATE TABLE "price_history" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "old_price" DECIMAL(10,2) NOT NULL,
    "new_price" DECIMAL(10,2) NOT NULL,
    "old_discount_price" DECIMAL(10,2),
    "new_discount_price" DECIMAL(10,2),
    "changed_by" TEXT NOT NULL,
    "reason" VARCHAR(500),
    "cart_impact_alert" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "price_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promotion_view" (
    "id" TEXT NOT NULL,
    "product_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "price" DECIMAL(10,2) NOT NULL,
    "discountPrice" DECIMAL(10,2) NOT NULL,
    "discount_percentage" DECIMAL(5,2) NOT NULL,
    "manager_profile_id" TEXT NOT NULL,
    "category_id" TEXT,
    "category_name" TEXT,
    "photo_url" TEXT,
    "stock_quantity" INTEGER NOT NULL,
    "is_out_of_stock" BOOLEAN NOT NULL DEFAULT false,
    "valid_from" TIMESTAMP(3) NOT NULL,
    "valid_until" TIMESTAMP(3) NOT NULL,
    "last_refresh" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "promotion_view_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "price_history_product_id_idx" ON "price_history"("product_id");

-- CreateIndex
CREATE INDEX "price_history_created_at_idx" ON "price_history"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "promotion_view_product_id_key" ON "promotion_view"("product_id");

-- CreateIndex
CREATE INDEX "promotion_view_valid_until_idx" ON "promotion_view"("valid_until");

-- CreateIndex
CREATE INDEX "promotion_view_discount_percentage_idx" ON "promotion_view"("discount_percentage");

-- CreateIndex
CREATE INDEX "promotion_view_manager_profile_id_idx" ON "promotion_view"("manager_profile_id");

-- CreateIndex
CREATE INDEX "products_name_description_idx" ON "products"("name", "description");

-- CreateIndex
CREATE INDEX "users_email_is_active_is_deleted_idx" ON "users"("email", "is_active", "is_deleted");

-- AddForeignKey
ALTER TABLE "price_history" ADD CONSTRAINT "price_history_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotion_view" ADD CONSTRAINT "promotion_view_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
