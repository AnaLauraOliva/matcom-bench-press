-- AlterTable
ALTER TABLE "Solicitud_Ajuste" DROP CONSTRAINT "Solicitud_Ajuste_pkey",
ADD COLUMN     "fecha_resolucion" DATE,
ADD COLUMN     "id_solicitud" SERIAL NOT NULL,
ADD COLUMN     "motivo" TEXT,
ALTER COLUMN "resultado" DROP NOT NULL,
ADD CONSTRAINT "Solicitud_Ajuste_pkey" PRIMARY KEY ("id_solicitud");

-- CreateTable
CREATE TABLE "Es_Modificacion" (
    "id_rutina_original" INTEGER NOT NULL,
    "id_rutina_modificada" INTEGER NOT NULL,

    CONSTRAINT "Es_Modificacion_pkey" PRIMARY KEY ("id_rutina_original","id_rutina_modificada")
);

-- CreateIndex
CREATE INDEX "Solicitud_Ajuste_id_cliente_id_rutina_idx" ON "Solicitud_Ajuste"("id_cliente", "id_rutina");

-- CreateIndex
CREATE INDEX "Solicitud_Ajuste_id_entrenador_idx" ON "Solicitud_Ajuste"("id_entrenador");

-- AddForeignKey
ALTER TABLE "Es_Modificacion" ADD CONSTRAINT "Es_Modificacion_id_rutina_original_fkey" FOREIGN KEY ("id_rutina_original") REFERENCES "Rutina"("id_rutina") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Es_Modificacion" ADD CONSTRAINT "Es_Modificacion_id_rutina_modificada_fkey" FOREIGN KEY ("id_rutina_modificada") REFERENCES "Rutina"("id_rutina") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Normalize legacy state if any pre-existing seed rows are present
UPDATE "Solicitud_Ajuste"
SET "estado" = 'Aplicado',
    "fecha_resolucion" = COALESCE("fecha_resolucion", "fecha")
WHERE "estado" = 'Resuelta';
