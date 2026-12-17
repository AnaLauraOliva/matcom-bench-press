import { z } from "zod";
import {
    TRAINER_PROGRAM_SORT_FIELDS,
    TRAINER_SORT_FIELDS,
} from "../../../application/gateways/trainers/trainer-gateway.js";
import { booleanQuery } from "../programs/program-schemas.js";

export const trainerIdParamsSchema = z.object({
    id: z.coerce.number().int().positive(),
});

export const listTrainersQuerySchema = z.object({
    search: z.string().trim().min(1).max(100).optional(),
    specialty: z.string().trim().min(1).max(100).optional(),
    programId: z.coerce.number().int().positive().optional(),
    isHeadTrainer: booleanQuery.optional(),
    active: booleanQuery.optional(),
    canGenerate: booleanQuery.optional(),
    canValidate: booleanQuery.optional(),
    sortBy: z.enum(TRAINER_SORT_FIELDS).optional(),
    sortOrder: z.enum(["asc", "desc"]).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const trainerProgramsQuerySchema = z.object({
    canGenerate: booleanQuery.optional(),
    canValidate: booleanQuery.optional(),
    sortBy: z
        .enum(TRAINER_PROGRAM_SORT_FIELDS)
        .optional()
        .describe(
            "Campo de orden: programId, name, objective, active, canGenerate o canValidate.",
        ),
    sortOrder: z
        .enum(["asc", "desc"])
        .optional()
        .describe("Dirección del orden: asc o desc."),
});
