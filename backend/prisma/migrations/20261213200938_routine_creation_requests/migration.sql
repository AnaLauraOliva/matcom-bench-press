-- CreateTable
CREATE TABLE "Solicitud_Creacion_Rutina" (
    "id_solicitud" SERIAL NOT NULL,
    "id_jefe_sala" INTEGER NOT NULL,
    "mensaje" TEXT NOT NULL,
    "estado" TEXT NOT NULL,
    "fecha" DATE NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Solicitud_Creacion_Rutina_pkey" PRIMARY KEY ("id_solicitud")
);

-- CreateTable
CREATE TABLE "Solicitud_Creacion_Rutina_Programa" (
    "id_solicitud" INTEGER NOT NULL,
    "id_programa" INTEGER NOT NULL,

    CONSTRAINT "Solicitud_Creacion_Rutina_Programa_pkey" PRIMARY KEY ("id_solicitud","id_programa")
);

-- CreateIndex
CREATE INDEX "Solicitud_Creacion_Rutina_id_jefe_sala_idx" ON "Solicitud_Creacion_Rutina"("id_jefe_sala");

-- CreateIndex
CREATE INDEX "Solicitud_Creacion_Rutina_estado_idx" ON "Solicitud_Creacion_Rutina"("estado");

-- AddForeignKey
ALTER TABLE "Solicitud_Creacion_Rutina" ADD CONSTRAINT "Solicitud_Creacion_Rutina_id_jefe_sala_fkey" FOREIGN KEY ("id_jefe_sala") REFERENCES "Jefe_de_sala"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Solicitud_Creacion_Rutina_Programa" ADD CONSTRAINT "Solicitud_Creacion_Rutina_Programa_id_solicitud_fkey" FOREIGN KEY ("id_solicitud") REFERENCES "Solicitud_Creacion_Rutina"("id_solicitud") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Solicitud_Creacion_Rutina_Programa" ADD CONSTRAINT "Solicitud_Creacion_Rutina_Programa_id_programa_fkey" FOREIGN KEY ("id_programa") REFERENCES "Programa_de_Entrenamiento"("id_programa") ON DELETE RESTRICT ON UPDATE CASCADE;
