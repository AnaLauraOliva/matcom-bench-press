/*
  Warnings:

  - Added the required column `type` to the `Peticion_Inscripcion` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Peticion_Inscripcion" ADD COLUMN     "type" "AssignamentType" NOT NULL;
