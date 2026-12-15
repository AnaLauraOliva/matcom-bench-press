-- El estado de baja lógica de una rutina se expone como is_deleted y se
-- almacena en la columna "eliminada". La migración anterior añadía "activo"
-- (true = vigente), así que se renombra e invierte su valor.
ALTER TABLE "Rutina" RENAME COLUMN "activo" TO "eliminada";
UPDATE "Rutina" SET "eliminada" = NOT "eliminada";
ALTER TABLE "Rutina" ALTER COLUMN "eliminada" SET DEFAULT false;
