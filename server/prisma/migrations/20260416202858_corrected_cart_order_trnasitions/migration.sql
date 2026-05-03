/*
  Warnings:

  - A unique constraint covering the columns `[session_id]` on the table `carts` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `total_price` to the `cart_items` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "CartStatus" AS ENUM ('ACTIVE', 'ABANDONED', 'CONVERTED', 'EXPIRED');

-- DropIndex
DROP INDEX "cart_items_cart_id_idx";

-- AlterTable
ALTER TABLE "cart_items" ADD COLUMN     "is_unavailable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "price_changed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "stock_changed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "total_price" DOUBLE PRECISION NOT NULL,
ALTER COLUMN "quantity" SET DEFAULT 1;

-- AlterTable
ALTER TABLE "carts" ADD COLUMN     "item_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "last_activity" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "session_id" TEXT,
ADD COLUMN     "status" "CartStatus" NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN     "total_amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
ALTER COLUMN "user_id" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "carts_session_id_key" ON "carts"("session_id");

-- CreateIndex
CREATE INDEX "carts_session_id_idx" ON "carts"("session_id");

-- CreateIndex
CREATE INDEX "carts_status_idx" ON "carts"("status");

-- CreateIndex
CREATE INDEX "carts_last_activity_idx" ON "carts"("last_activity");
