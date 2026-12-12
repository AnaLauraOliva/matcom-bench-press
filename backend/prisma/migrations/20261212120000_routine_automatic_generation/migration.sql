-- Marca de origen de la rutina. Las rutinas existentes se consideran
-- generadas automáticamente; la creación manual guarda explícitamente false.
ALTER TABLE "Rutina"
    ADD COLUMN "generada_automaticamente" BOOLEAN NOT NULL DEFAULT true;
