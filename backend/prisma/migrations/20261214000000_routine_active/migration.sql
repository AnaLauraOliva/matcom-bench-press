-- Las rutinas validadas dejan de eliminarse físicamente: se desactivan para
-- conservar el progreso de los clientes.
ALTER TABLE "Rutina" ADD COLUMN "activo" BOOLEAN NOT NULL DEFAULT true;
