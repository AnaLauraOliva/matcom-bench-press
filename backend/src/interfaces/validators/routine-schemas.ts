import { z } from "zod";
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