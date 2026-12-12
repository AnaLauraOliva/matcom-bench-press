-- AlterTable
CREATE SEQUENCE IF NOT EXISTS "Sesion_id_sesion_seq";

ALTER TABLE "Sesion"
    ADD COLUMN "tasa_finalizacion" DECIMAL(5,2) NOT NULL DEFAULT 0,
    ADD COLUMN "total_ejercicios_rutina" INTEGER NOT NULL DEFAULT 0,
    ALTER COLUMN "id_sesion" SET DEFAULT nextval('"Sesion_id_sesion_seq"'),
    ALTER COLUMN "observaciones" DROP NOT NULL,
    ALTER COLUMN "fecha" SET DEFAULT CURRENT_TIMESTAMP;

ALTER SEQUENCE "Sesion_id_sesion_seq" OWNED BY "Sesion"."id_sesion";

SELECT setval(
    '"Sesion_id_sesion_seq"',
    COALESCE((SELECT MAX("id_sesion") FROM "Sesion"), 0) + 1,
    false
);

-- CreateTable
CREATE TABLE "Sesion_Ejercicio" (
    "id_sesion" INTEGER NOT NULL,
    "id_ejercicio" INTEGER NOT NULL,
    "completado" BOOLEAN NOT NULL DEFAULT false,
    "notas" TEXT,

    CONSTRAINT "Sesion_Ejercicio_pkey" PRIMARY KEY ("id_sesion","id_ejercicio")
);

-- CreateIndex
CREATE UNIQUE INDEX "Sesion_id_sesion_key" ON "Sesion"("id_sesion");

-- CreateIndex
CREATE INDEX "Sesion_id_cliente_fecha_idx" ON "Sesion"("id_cliente", "fecha");

-- CreateIndex
CREATE INDEX "Sesion_id_rutina_fecha_idx" ON "Sesion"("id_rutina", "fecha");

-- CreateIndex
CREATE INDEX "Sesion_Ejercicio_id_ejercicio_idx" ON "Sesion_Ejercicio"("id_ejercicio");

-- AddForeignKey
ALTER TABLE "Sesion_Ejercicio" ADD CONSTRAINT "Sesion_Ejercicio_id_sesion_fkey" FOREIGN KEY ("id_sesion") REFERENCES "Sesion"("id_sesion") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Sesion_Ejercicio" ADD CONSTRAINT "Sesion_Ejercicio_id_ejercicio_fkey" FOREIGN KEY ("id_ejercicio") REFERENCES "Ejercicio"("id_ejercicio") ON DELETE RESTRICT ON UPDATE CASCADE;
