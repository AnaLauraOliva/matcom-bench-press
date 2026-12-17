import { z } from "zod";
import {
    PENDING_ROUTINE_SORT_FIELDS,
    ROUTINE_SORT_FIELDS,
    ROUTINE_VALIDATION_HISTORY_SORT_FIELDS,
} from "../../../application/gateways/routines/routine-gateway.js";
import { BLOCK_TYPES } from "../../../domain/entities/routines/block-types.js";
import type { BlockType } from "../../../domain/entities/routines/block-types.js";
import { EXERCISE_INTENSITIES } from "../../../domain/entities/exercises/exercise.js";
import {
    MAX_ROUTINE_EXERCISES,
    MIN_ROUTINE_EXERCISES,
    ROUTINE_NAME_MAX_LENGTH,
} from "../../../domain/entities/routines/routine-generation.js";
import { ROUTINE_VALIDATION_STATUSES } from "../../../domain/entities/routines/routine-summary.js";

const positiveInt = z.number().int().positive();
const positiveId = z.coerce.number().int().positive();

const isoDateStart = z.iso
    .date()
    .transform((value) => new Date(`${value}T00:00:00.000Z`));
const isoDateEnd = z.iso
    .date()
    .transform((value) => new Date(`${value}T23:59:59.999Z`));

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
    sortBy: z
        .enum(ROUTINE_SORT_FIELDS)
        .optional()
        .describe(
            "Campo de orden: id, date, name, strength, cardio, flexibility, exercisesNumber, validationDate, validationStatus, validatorName, validationObservations, creatorName, creatorSpecialty, assignedClientsCount, automaticGeneration, is_deleted, assignmentState o active.",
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

// Query de GET /api/validation/routines
export const pendingRoutinesQuerySchema = z.object({
    sortBy: z
        .enum(PENDING_ROUTINE_SORT_FIELDS)
        .optional()
        .describe(
            "Campo de orden: id, name, date, creatorName o programName.",
        ),
    sortOrder: z
        .enum(["asc", "desc"])
        .optional()
        .describe("Dirección del orden: asc o desc."),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const routineValidationHistoryQuerySchema = z
    .object({
        // Texto libre sobre el nombre del actor y las observaciones.
        search: z
            .string()
            .trim()
            .min(1)
            .max(100)
            .optional()
            .describe("Busca por nombre del actor o por observaciones."),
        state: z
            .enum(ROUTINE_VALIDATION_STATUSES)
            .optional()
            .describe("Estado del evento: Pendiente, Aprobada o Rechazada."),
        actorId: positiveId
            .optional()
            .describe("Identificador del usuario que realizó la acción."),
        dateFrom: isoDateStart
            .optional()
            .describe("Primer día del rango, inclusive (YYYY-MM-DD)."),
        dateTo: isoDateEnd
            .optional()
            .describe("Último día del rango, inclusive (YYYY-MM-DD)."),
        sortBy: z
            .enum(ROUTINE_VALIDATION_HISTORY_SORT_FIELDS)
            .optional()
            .describe(
                "Campo de orden: id (del evento), date, state o actorName.",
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

export const generateRoutineBodySchema = z
    .object({
        name: z.string().trim().max(ROUTINE_NAME_MAX_LENGTH).default(""),
        programIds: z.array(positiveInt).min(1).max(20),
        muscleGroupIds: z.array(positiveInt).max(50).default([]),
        exerciseCount: z
            .number()
            .int()
            .min(MIN_ROUTINE_EXERCISES)
            .max(MAX_ROUTINE_EXERCISES),
        typeProportions: z
            .object({
                FUERZA: z.number().min(0),
                CARDIO: z.number().min(0),
                FLEXIBILIDAD: z.number().min(0),
            })
            .refine(
                (p) => {
                    const sum = p.FUERZA + p.CARDIO + p.FLEXIBILIDAD;
                    return (
                        Math.abs(sum - 100) <= 0.001 ||
                        Math.abs(sum - 1) <= 0.001
                    );
                },
                { message: "Las proporciones por tipo deben sumar 100 (o 1)." },
            ),
        intensity: z.enum(EXERCISE_INTENSITIES).default("MEDIA"),
        exercises: z
            .array(
                z.object({
                    idExercise: positiveInt,
                    intensity: z.enum(EXERCISE_INTENSITIES).optional(),
                }),
            )
            .max(100)
            .default([]),
    })
    .strict()
    .refine(
        (data) =>
            new Set(data.exercises.map((exercise) => exercise.idExercise))
                .size <= data.exerciseCount,
        {
            message:
                "La cantidad de ejercicios no puede ser menor que los ejercicios seleccionados.",
            path: ["exerciseCount"],
        },
    );

// ── Generación manual ───────────────────────────────────────────────────────
// Todos los campos del bloque son obligatorios; los que no aplican se envían
// explícitamente como null.
export interface ManualRoutineBlockExerciseBody {
    readonly exerciseId: number;
    readonly order: number;
    readonly sets: number | null;
    readonly repetitions: number | null;
    readonly time: number | null;
}

export interface ManualRoutineBlockBody {
    readonly type: BlockType;
    readonly order: number;
    readonly duration: number | null;
    readonly repetitions: number | null;
    readonly rest: number | null;
    readonly exercises: readonly ManualRoutineBlockExerciseBody[];
    readonly blocks: readonly ManualRoutineBlockBody[];
}

const manualRoutineBlockExerciseSchema: z.ZodType<ManualRoutineBlockExerciseBody> =
    z
        .object({
            exerciseId: positiveInt,
            order: z.number().int().positive(),
            sets: z.number().int().positive().nullable(),
            repetitions: z.number().int().positive().nullable(),
            time: z.number().int().positive().nullable(),
        })
        .strict();

const manualRoutineBlockSchema: z.ZodType<ManualRoutineBlockBody> = z.lazy(
    () =>
        z
            .object({
                type: z.enum(BLOCK_TYPES),
                order: z.number().int().positive(),
                duration: z.number().int().nonnegative().nullable(),
                repetitions: z.number().int().nonnegative().nullable(),
                rest: z.number().int().nonnegative().nullable(),
                exercises: z.array(manualRoutineBlockExerciseSchema),
                blocks: z.array(manualRoutineBlockSchema),
            })
            .strict(),
);

export const manualRoutineBodySchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(1, "El nombre de la rutina es obligatorio.")
            .max(ROUTINE_NAME_MAX_LENGTH),
        programIds: z
            .array(positiveInt)
            .min(1, "Debe seleccionarse al menos un programa.")
            .max(20),
        exerciseIds: z
            .array(positiveInt)
            .min(MIN_ROUTINE_EXERCISES, "Debe seleccionarse al menos un ejercicio.")
            .max(MAX_ROUTINE_EXERCISES),
        structure: z
            .object({
                version: z.number().int().positive(),
                blocks: z
                    .array(manualRoutineBlockSchema)
                    .min(1, "La estructura debe contener al menos un bloque."),
            })
            .strict(),
    })
    .strict();
