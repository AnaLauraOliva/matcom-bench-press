import { z } from "zod";
import { SESSION_SORT_FIELDS } from "../../../application/gateways/sessions/training-session-gateway.js";
import {
    MAX_SESSION_DURATION_MINUTES,
    MAX_SESSION_EXERCISES,
    MAX_SESSION_EXERCISE_NOTES_LENGTH,
    MAX_SESSION_OBSERVATIONS_LENGTH,
    MIN_SESSION_DURATION_MINUTES,
} from "../../../domain/entities/sessions/training-session.js";

const positiveInt = z.number().int().positive();
const positiveId = z.coerce.number().int().positive();

const isoDateUtc = z.iso
    .date()
    .transform((value) => new Date(`${value}T00:00:00.000Z`));

const isoDateEndUtc = z.iso
    .date()
    .transform((value) => new Date(`${value}T23:59:59.999Z`));

export const sessionIdParamsSchema = z.object({
    id: positiveId,
});

export const sessionExerciseBodySchema = z.object({
    exerciseId: positiveInt,
    completed: z.boolean(),
    notes: z
        .string()
        .trim()
        .max(MAX_SESSION_EXERCISE_NOTES_LENGTH)
        .nullish(),
});

export const registerSessionBodySchema = z.object({
    routineId: positiveInt,
    date: isoDateUtc.optional(),
    durationMinutes: z
        .number()
        .int()
        .min(MIN_SESSION_DURATION_MINUTES)
        .max(MAX_SESSION_DURATION_MINUTES),
    observations: z
        .string()
        .trim()
        .max(MAX_SESSION_OBSERVATIONS_LENGTH)
        .nullish(),
    exercises: z
        .array(sessionExerciseBodySchema)
        .min(1, "Debe registrarse al menos un ejercicio ejecutado.")
        .max(MAX_SESSION_EXERCISES)
        .refine(
            (items) =>
                new Set(items.map((item) => item.exerciseId)).size ===
                items.length,
            {
                message:
                    "exercises no puede contener identificadores de ejercicio repetidos",
            },
        ),
});

export const listSessionsQuerySchema = z
    .object({
        clientId: positiveId.optional(),
        routineId: positiveId.optional(),
        programId: positiveId.optional(),
        dateFrom: isoDateUtc.optional(),
        dateTo: isoDateEndUtc.optional(),
        sortBy: z
            .enum(SESSION_SORT_FIELDS)
            .optional()
            .describe(
                "Campo de orden: id, clientName, routineName, date, durationMinutes, observations, executedExercisesCount, completedExercisesCount, totalRoutineExercises o completionRate.",
            ),
        sortOrder: z
            .enum(["asc", "desc"])
            .optional()
            .describe("Dirección del orden: asc o desc."),
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
    })
    .superRefine((data, ctx) => {
        if (
            data.dateFrom !== undefined &&
            data.dateTo !== undefined &&
            data.dateFrom > data.dateTo
        ) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "dateFrom no puede ser posterior a dateTo",
                path: ["dateFrom"],
            });
        }
    });
