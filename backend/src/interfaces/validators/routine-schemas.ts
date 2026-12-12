import { z } from "zod";
import { BLOCK_TYPES } from "../../domain/entities/block-types.js";
import type { BlockType } from "../../domain/entities/block-types.js";
import { EXERCISE_INTENSITIES } from "../../domain/entities/exercise.js";
import {
    MAX_ROUTINE_EXERCISES,
    MIN_ROUTINE_EXERCISES,
    ROUTINE_NAME_MAX_LENGTH,
} from "../../domain/entities/routine-generation.js";

const positiveInt = z.number().int().positive();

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
        force: z.boolean().default(false),
    })
    .strict();
