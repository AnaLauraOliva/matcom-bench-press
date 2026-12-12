-- CreateTable
CREATE TABLE "Historial_Validacion_Rutina" (
    "id_validacion" SERIAL NOT NULL,
    "id_rutina" INTEGER NOT NULL,
    "estado" TEXT NOT NULL,
    "fecha" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "observaciones" TEXT NOT NULL DEFAULT '',
    "id_actor" INTEGER NOT NULL,

    CONSTRAINT "Historial_Validacion_Rutina_pkey" PRIMARY KEY ("id_validacion")
);

-- CreateIndex
CREATE INDEX "Historial_Validacion_Rutina_id_rutina_idx" ON "Historial_Validacion_Rutina"("id_rutina");

-- CreateIndex
CREATE INDEX "Historial_Validacion_Rutina_id_actor_idx" ON "Historial_Validacion_Rutina"("id_actor");

-- AddForeignKey
ALTER TABLE "Historial_Validacion_Rutina" ADD CONSTRAINT "Historial_Validacion_Rutina_id_rutina_fkey" FOREIGN KEY ("id_rutina") REFERENCES "Rutina"("id_rutina") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Historial_Validacion_Rutina" ADD CONSTRAINT "Historial_Validacion_Rutina_id_actor_fkey" FOREIGN KEY ("id_actor") REFERENCES "Usuario"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Backfill: cada rutina existente nace como Pendiente con su creador como actor.
INSERT INTO "Historial_Validacion_Rutina" ("id_rutina", "estado", "fecha", "observaciones", "id_actor")
SELECT r."id_rutina", 'Pendiente', r."fecha", '', r."id_creador"
FROM "Rutina" r;

-- Backfill: cada validación existente agrega su evento con el validador como actor.
INSERT INTO "Historial_Validacion_Rutina" ("id_rutina", "estado", "fecha", "observaciones", "id_actor")
SELECT v."id_rutina",
       CASE WHEN v."aprobada" THEN 'Aprobada' ELSE 'Rechazada' END,
       v."fecha",
       v."observaciones",
       v."id_validador"
FROM "Validar_Rutina" v;
