/*
  Warnings:

  - You are about to drop the column `price_ht` on the `products` table. All the data in the column will be lost.
  - You are about to drop the column `price_ttc` on the `products` table. All the data in the column will be lost.
  - You are about to drop the column `tax_rate` on the `products` table. All the data in the column will be lost.
  - Added the required column `price` to the `products` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "products" DROP COLUMN "price_ht",
DROP COLUMN "price_ttc",
DROP COLUMN "tax_rate",
ADD COLUMN     "price" DOUBLE PRECISION NOT NULL;
