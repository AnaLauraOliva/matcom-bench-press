/*
  Warnings:

  - Added the required column `date` to the `Peticion_Asignacion` table without a default value. This is not possible if the table is not empty.
  - Added the required column `date` to the `Peticion_Inscripcion` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Peticion_Asignacion" ADD COLUMN     "date" DATE NOT NULL;

-- AlterTable
ALTER TABLE "Peticion_Inscripcion" ADD COLUMN     "date" DATE NOT NULL;
