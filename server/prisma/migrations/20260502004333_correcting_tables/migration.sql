/*
  Warnings:

  - The values [add,remove,restock,adjust] on the enum `StockMovementType` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `deleted_at` on the `categories` table. All the data in the column will be lost.
  - You are about to drop the column `deleted_by` on the `categories` table. All the data in the column will be lost.
  - You are about to drop the column `description` on the `categories` table. All the data in the column will be lost.
  - You are about to drop the column `image_url` on the `categories` table. All the data in the column will be lost.
  - You are about to drop the column `is_deleted` on the `categories` table. All the data in the column will be lost.
  - You are about to drop the column `likes` on the `reviews` table. All the data in the column will be lost.
  - You are about to drop the `promo_code_usage` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `promo_codes` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `promotions` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NotificationChannel" ADD VALUE 'sms';
ALTER TYPE "NotificationChannel" ADD VALUE 'push';
ALTER TYPE "NotificationChannel" ADD VALUE 'in_app';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NotificationType" ADD VALUE 'commission';
ALTER TYPE "NotificationType" ADD VALUE 'review';
ALTER TYPE "NotificationType" ADD VALUE 'company_status';
ALTER TYPE "NotificationType" ADD VALUE 'broadcast';

-- AlterEnum
BEGIN;
CREATE TYPE "StockMovementType_new" AS ENUM ('order', 'return', 'adjustment', 'loss', 'import');
ALTER TABLE "stock_movements" ALTER COLUMN "type" TYPE "StockMovementType_new" USING ("type"::text::"StockMovementType_new");
ALTER TYPE "StockMovementType" RENAME TO "StockMovementType_old";
ALTER TYPE "StockMovementType_new" RENAME TO "StockMovementType";
DROP TYPE "public"."StockMovementType_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "promo_code_usage" DROP CONSTRAINT "promo_code_usage_promo_code_id_fkey";

-- DropForeignKey
ALTER TABLE "promo_code_usage" DROP CONSTRAINT "promo_code_usage_promotion_id_fkey";

-- DropForeignKey
ALTER TABLE "promo_codes" DROP CONSTRAINT "promo_codes_promotion_id_fkey";

-- DropIndex
DROP INDEX "categories_is_deleted_idx";

-- AlterTable
ALTER TABLE "categories" DROP COLUMN "deleted_at",
DROP COLUMN "deleted_by",
DROP COLUMN "description",
DROP COLUMN "image_url",
DROP COLUMN "is_deleted";

-- AlterTable
ALTER TABLE "manager_profiles" ADD COLUMN     "average_rating" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "commission_rate" DOUBLE PRECISION NOT NULL DEFAULT 2.5,
ADD COLUMN     "company_deactivated_at" TIMESTAMP(3),
ADD COLUMN     "company_deactivated_by" TEXT,
ADD COLUMN     "company_is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "deactivated_at" TIMESTAMP(3),
ADD COLUMN     "deactivated_by" TEXT,
ADD COLUMN     "deactivation_reason" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "rated_product_count" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "broadcast_role" "UserRole",
ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "is_broadcast" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "is_deleted" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "manager_profile_id" TEXT;

-- AlterTable
ALTER TABLE "order_items" ADD COLUMN     "company_name" TEXT,
ADD COLUMN     "company_slug" TEXT,
ADD COLUMN     "manager_profile_id" TEXT;

-- AlterTable
ALTER TABLE "reviews" DROP COLUMN "likes",
ADD COLUMN     "like_count" INTEGER NOT NULL DEFAULT 0;

-- DropTable
DROP TABLE "promo_code_usage";

-- DropTable
DROP TABLE "promo_codes";

-- DropTable
DROP TABLE "promotions";

-- DropEnum
DROP TYPE "PromotionStatus";

-- DropEnum
DROP TYPE "PromotionType";

-- CreateTable
CREATE TABLE "review_likes" (
    "id" TEXT NOT NULL,
    "review_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "review_likes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commissions" (
    "id" TEXT NOT NULL,
    "manager_profile_id" TEXT NOT NULL,
    "period_start" TIMESTAMP(3) NOT NULL,
    "period_end" TIMESTAMP(3) NOT NULL,
    "total_sales" DOUBLE PRECISION NOT NULL,
    "commission_rate" DOUBLE PRECISION NOT NULL,
    "commission_amount" DOUBLE PRECISION NOT NULL,
    "order_count" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "commissions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "review_likes_review_id_idx" ON "review_likes"("review_id");

-- CreateIndex
CREATE UNIQUE INDEX "review_likes_review_id_user_id_key" ON "review_likes"("review_id", "user_id");

-- CreateIndex
CREATE INDEX "commissions_manager_profile_id_idx" ON "commissions"("manager_profile_id");

-- CreateIndex
CREATE INDEX "commissions_period_start_period_end_idx" ON "commissions"("period_start", "period_end");

-- CreateIndex
CREATE INDEX "order_items_manager_profile_id_idx" ON "order_items"("manager_profile_id");

-- AddForeignKey
ALTER TABLE "review_likes" ADD CONSTRAINT "review_likes_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_likes" ADD CONSTRAINT "review_likes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_manager_profile_id_fkey" FOREIGN KEY ("manager_profile_id") REFERENCES "manager_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commissions" ADD CONSTRAINT "commissions_manager_profile_id_fkey" FOREIGN KEY ("manager_profile_id") REFERENCES "manager_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
