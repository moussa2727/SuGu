/*
  Warnings:

  - A unique constraint covering the columns `[user_id,status]` on the table `carts` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[session_id,status]` on the table `carts` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "carts_user_id_status_key" ON "carts"("user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "carts_session_id_status_key" ON "carts"("session_id", "status");
