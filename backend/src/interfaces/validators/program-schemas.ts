import { z } from "zod";
import { ROUTINE_VALIDATION_STATUSES } from "../../domain/entities/routine-summary.js";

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

export const ROUTINE_SORT_FIELDS = [
    "date",
    "name",
    "strength",
    "cardio",
    "flexibility",
    "exercisesNumber",
    "validationDate",
] as const;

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
