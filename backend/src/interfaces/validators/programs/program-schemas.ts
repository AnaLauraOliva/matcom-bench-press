import { z } from "zod";
import {
    PROGRAM_SORT_FIELDS,
} from "../../../application/gateways/programs/program-gateway.js";
import {
    ROUTINE_ASSIGNMENT_FILTERS,
    ROUTINE_SORT_FIELDS,
} from "../../../application/gateways/routines/routine-gateway.js";
import { ROUTINE_VALIDATION_STATUSES } from "../../../domain/entities/routines/routine-summary.js";

export const programIdParamsSchema = z.object({
    id: z.coerce.number().int().positive(),
});

export const booleanQuery = z
    .enum(["true", "false"])
    .transform((value) => value === "true");

export const listProgramsQuerySchema = z.object({
    search: z.string().trim().min(1).max(100).optional(),
    active: booleanQuery.optional(),
    canGenerate: booleanQuery.optional(),
    canValidate: booleanQuery.optional(),
    sortBy: z
        .enum(PROGRAM_SORT_FIELDS)
        .optional()
        .describe(
            "Campo de orden: programId, name, description, objective, active, routineCount, enrolledClientsCount o attends.",
        ),
    sortOrder: z
        .enum(["asc", "desc"])
        .optional()
        .describe("Dirección del orden: asc o desc."),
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

const isoDateStart = z.iso
    .date()
    .transform((value) => new Date(`${value}T00:00:00.000Z`));

const isoDateEnd = z.iso
    .date()
    .transform((value) => new Date(`${value}T23:59:59.999Z`));

export const programRoutinesQuerySchema = z
    .object({
        search: z.string().trim().min(1).max(100).optional(),
        creatorId: z.coerce.number().int().positive().optional(),
        creatorName: z.string().trim().min(1).max(100).optional(),
        validationStatus: z.enum(ROUTINE_VALIDATION_STATUSES).optional(),
        dateFrom: isoDateStart.optional(),
        dateTo: isoDateEnd.optional(),
        minStrength: z.coerce.number().min(0).optional(),
        maxStrength: z.coerce.number().min(0).optional(),
        minCardio: z.coerce.number().min(0).optional(),
        maxCardio: z.coerce.number().min(0).optional(),
        minFlexibility: z.coerce.number().min(0).optional(),
        maxFlexibility: z.coerce.number().min(0).optional(),
        minExercisesNumber: z.coerce.number().int().min(0).optional(),
        maxExercisesNumber: z.coerce.number().int().min(0).optional(),
        assignedClientId: z.coerce.number().int().positive().optional(),
        assignment: z.enum(ROUTINE_ASSIGNMENT_FILTERS).optional(),
        validatorId: z.coerce.number().int().positive().optional(),
        validationDateFrom: isoDateStart.optional(),
        validationDateTo: isoDateEnd.optional(),
        sortBy: z.enum(ROUTINE_SORT_FIELDS).optional(),
        sortOrder: z.enum(["asc", "desc"]).optional(),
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
    })
    .superRefine((data, ctx) => {
        // ─── Pares min / max numéricos ───
        const numericPairs = [
            {
                min: data.minStrength,
                max: data.maxStrength,
                minKey: "minStrength",
                maxKey: "maxStrength",
            },
            {
                min: data.minCardio,
                max: data.maxCardio,
                minKey: "minCardio",
                maxKey: "maxCardio",
            },
            {
                min: data.minFlexibility,
                max: data.maxFlexibility,
                minKey: "minFlexibility",
                maxKey: "maxFlexibility",
            },
            {
                min: data.minExercisesNumber,
                max: data.maxExercisesNumber,
                minKey: "minExercisesNumber",
                maxKey: "maxExercisesNumber",
            },
        ] as const;

        for (const { min, max, minKey, maxKey } of numericPairs) {
            if (min !== undefined && max !== undefined && min > max) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: `${minKey} no puede ser mayor que ${maxKey}`,
                    path: [minKey],
                });
            }
        }

        // ─── Pares de fechas ───
        // Los valores ya están transformados a Date, así que se comparan por tiempo.
        const datePairs = [
            {
                from: data.dateFrom,
                to: data.dateTo,
                fromKey: "dateFrom",
                toKey: "dateTo",
            },
            {
                from: data.validationDateFrom,
                to: data.validationDateTo,
                fromKey: "validationDateFrom",
                toKey: "validationDateTo",
            },
        ] as const;

        for (const { from, to, fromKey, toKey } of datePairs) {
            if (from !== undefined && to !== undefined && from > to) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: `${fromKey} no puede ser posterior a ${toKey}`,
                    path: [fromKey],
                });
            }
        }
    });


// ═══════════════ Gestión de programas (alta, edición, permisos, inscripciones) ═══════════════

export const ENROLLMENT_STATES = ["Activo", "Inactivo", "Completado"] as const;

const programText = {
    name: z.string().trim().min(1).max(100),
    objective: z.string().trim().min(1).max(255),
    description: z.string().trim().min(1).max(1000),
};

// Un programa debe cubrir al menos un grupo muscular y sin repetidos
const muscleGroupIdsSchema = z
    .array(z.number().int().positive())
    .min(1)
    .max(50)
    .refine((ids) => new Set(ids).size === ids.length, {
        message: "muscleGroupIds no puede contener ids repetidos",
    });

export const createProgramBodySchema = z.object({
    ...programText,
    muscleGroupIds: muscleGroupIdsSchema,
});

export const updateProgramBodySchema = z
    .object({
        name: programText.name.optional(),
        objective: programText.objective.optional(),
        description: programText.description.optional(),
        active: z.boolean().optional(),
        muscleGroupIds: muscleGroupIdsSchema.optional(),
    })
    .refine((data) => Object.values(data).some((v) => v !== undefined), {
        message: "Debe indicarse al menos un campo a modificar",
    });

export const programTrainerParamsSchema = z.object({
    id: z.coerce.number().int().positive(),
    trainerId: z.coerce.number().int().positive(),
});

export const trainerPermissionsBodySchema = z.object({
    canGenerate: z.boolean(),
    canValidate: z.boolean(),
});

export const programClientParamsSchema = z.object({
    id: z.coerce.number().int().positive(),
    clientId: z.coerce.number().int().positive(),
});

export const enrollClientBodySchema = z.object({
    clientId: z.number().int().positive(),
    // Opcional: si falta y hay solicitud pendiente, su tipo decide el estado;
    // sin solicitud, se inscribe como Activo.
    state: z.enum(ENROLLMENT_STATES).optional(),
});
