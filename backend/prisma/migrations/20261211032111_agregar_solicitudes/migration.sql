-- CreateTable
CREATE TABLE "Es_Modificacion" (
    "id_rutina_original" INTEGER NOT NULL,
    "id_rutina_modificada" INTEGER NOT NULL,

    CONSTRAINT "Es_Modificacion_pkey" PRIMARY KEY ("id_rutina_original","id_rutina_modificada")
);

-- CreateTable
CREATE TABLE "Peticion_Inscripcion" (
    "idRequest" SERIAL NOT NULL,
    "id_cliente" INTEGER NOT NULL,
    "id_programa_entrenamiento" INTEGER NOT NULL,

    CONSTRAINT "Peticion_Inscripcion_pkey" PRIMARY KEY ("idRequest")
);

-- CreateTable
CREATE TABLE "Peticion_Asignacion" (
    "idRequest" SERIAL NOT NULL,
    "id_cliente" INTEGER NOT NULL,
    "id_rutina" INTEGER NOT NULL,

    CONSTRAINT "Peticion_Asignacion_pkey" PRIMARY KEY ("idRequest")
);

-- CreateIndex
CREATE UNIQUE INDEX "Peticion_Inscripcion_id_cliente_id_programa_entrenamiento_key" ON "Peticion_Inscripcion"("id_cliente", "id_programa_entrenamiento");

-- CreateIndex
CREATE UNIQUE INDEX "Peticion_Asignacion_id_cliente_id_rutina_key" ON "Peticion_Asignacion"("id_cliente", "id_rutina");

-- AddForeignKey
ALTER TABLE "Es_Modificacion" ADD CONSTRAINT "Es_Modificacion_id_rutina_original_fkey" FOREIGN KEY ("id_rutina_original") REFERENCES "Rutina"("id_rutina") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Es_Modificacion" ADD CONSTRAINT "Es_Modificacion_id_rutina_modificada_fkey" FOREIGN KEY ("id_rutina_modificada") REFERENCES "Rutina"("id_rutina") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Peticion_Inscripcion" ADD CONSTRAINT "Peticion_Inscripcion_id_cliente_fkey" FOREIGN KEY ("id_cliente") REFERENCES "Cliente"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Peticion_Inscripcion" ADD CONSTRAINT "Peticion_Inscripcion_id_programa_entrenamiento_fkey" FOREIGN KEY ("id_programa_entrenamiento") REFERENCES "Programa_de_Entrenamiento"("id_programa") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Peticion_Asignacion" ADD CONSTRAINT "Peticion_Asignacion_id_cliente_fkey" FOREIGN KEY ("id_cliente") REFERENCES "Cliente"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Peticion_Asignacion" ADD CONSTRAINT "Peticion_Asignacion_id_rutina_fkey" FOREIGN KEY ("id_rutina") REFERENCES "Rutina"("id_rutina") ON DELETE RESTRICT ON UPDATE CASCADE;
