-- CreateEnum
CREATE TYPE "Intensity" AS ENUM ('BAJA', 'MEDIA', 'ALTA');

-- AlterTable
ALTER TABLE "Ejercicio" ADD COLUMN     "intensidad" "Intensity" NOT NULL DEFAULT 'MEDIA';
