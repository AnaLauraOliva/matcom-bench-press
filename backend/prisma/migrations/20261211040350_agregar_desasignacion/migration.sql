/*
  Warnings:

  - Added the required column `type` to the `Peticion_Asignacion` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "AssignamentType" AS ENUM ('ASIGNAR', 'DESASIGNAR');

-- AlterTable
ALTER TABLE "Peticion_Asignacion" ADD COLUMN     "type" "AssignamentType" NOT NULL;
