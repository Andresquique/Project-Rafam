/*
  Warnings:

  - A unique constraint covering the columns `[googleId]` on the table `Credencial` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Credencial" ADD COLUMN     "googleId" TEXT,
ALTER COLUMN "password" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Credencial_googleId_key" ON "Credencial"("googleId");
