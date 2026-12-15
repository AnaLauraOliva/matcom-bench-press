-- DropForeignKey
ALTER TABLE "Puede_Validar_Rutina" DROP CONSTRAINT "Puede_Validar_Rutina_id_entrenador_fkey";

-- AddForeignKey
ALTER TABLE "Puede_Validar_Rutina" ADD CONSTRAINT "Puede_Validar_Rutina_id_entrenador_fkey" FOREIGN KEY ("id_entrenador") REFERENCES "Jefe_de_sala"("id_usuario") ON DELETE RESTRICT ON UPDATE CASCADE;
