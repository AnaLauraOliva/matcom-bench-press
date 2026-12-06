import { z } from "zod";

export const routineIdParamsSchema = z.object({
    id: z.coerce
        .number()
        .int()
        .positive()
        .describe("Identificador entero positivo de la rutina."),
});

export const routineBlocksQuerySchema = z.object({
    blocks: z
        .enum(["true", "false"])
        .optional()
        .describe(
            'Si es "true", incluye la estructura de bloques desde MongoDB; por defecto no se incluye.',
        ),
});
/*
export const routineListQuerySchema = z.object({
    page: z.coerce
        .number()
        .int()
        .positive()
        .default(1)
        .describe("Número de página (entero positivo). Por defecto 1."),
    limit: z.coerce
        .number()
        .int()
        .positive()
        .max(100)
        .default(20)
        .describe(
            "Cantidad de rutinas por página (entero positivo, máximo 100). Por defecto 20.",
        ),
});
*/