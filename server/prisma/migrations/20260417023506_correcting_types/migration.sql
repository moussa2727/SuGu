/*
  Warnings:

  - You are about to drop the column `cart_impact_alert` on the `price_history` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "last_retry_at" TIMESTAMP(3),
ADD COLUMN     "retry_count" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "price_history" DROP COLUMN "cart_impact_alert",
ADD COLUMN     "cart_impact_amount" DOUBLE PRECISION;

-- CreateIndex
CREATE INDEX "notifications_status_channel_idx" ON "notifications"("status", "channel");
