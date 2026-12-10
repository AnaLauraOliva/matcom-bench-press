import { z } from "zod";

export const routineIdParamsSchema = z.object({
    id: z.coerce
        .number()
        .int()
        .positive()
});

export const rejectRoutineBodySchema = z.object({
    observations: z
        .string()
        .trim()
        .min(1, "Las observaciones son obligatorias."),
});

export const routineBlocksQuerySchema = z.object({
    blocks: z
        .enum(["true", "false"])
        .optional(),
});
export const routineListQuerySchema = z.object({
    page: z.coerce
        .number()
        .int()
        .min(1)
        .default(1),
    limit: z.coerce
        .number()
        .int()
        .min(1)
        .max(100)
        .default(20),
});