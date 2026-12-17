import { z } from 'zod';
import { EXERCISE_SORT_FIELDS } from '../../../application/gateways/exercises/exercise-gateway.js';
import {
  EXERCISE_DESCRIPTION_MAX_LENGTH,
  EXERCISE_INTENSITIES,
  EXERCISE_NAME_MAX_LENGTH,
  EXERCISE_NAME_MIN_LENGTH,
  EXERCISE_TYPES,
} from '../../../domain/entities/exercises/exercise.js';

const positiveInt = z.number().int().positive();

// El id llega en la ruta como texto ("/exercises/5"); aquí se convierte a número y se valida.
export const exerciseIdParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
});

// Crear: todos los campos son obligatorios.
export const createExerciseBodySchema = z
  .object({
    name: z.string().trim().min(EXERCISE_NAME_MIN_LENGTH).max(EXERCISE_NAME_MAX_LENGTH),
    description: z.string().trim().min(1).max(EXERCISE_DESCRIPTION_MAX_LENGTH),
    intensity: z.enum(EXERCISE_INTENSITIES),
    types: z.array(z.enum(EXERCISE_TYPES)).min(1).max(EXERCISE_TYPES.length),
    muscleGroupIds: z.array(positiveInt).min(1).max(20),
  })
  .strict();

// Editar: todos opcionales, pero al menos uno.
export const updateExerciseBodySchema = z
  .object({
    name: z.string().trim().min(EXERCISE_NAME_MIN_LENGTH).max(EXERCISE_NAME_MAX_LENGTH).optional(),
    description: z.string().trim().min(1).max(EXERCISE_DESCRIPTION_MAX_LENGTH).optional(),
    intensity: z.enum(EXERCISE_INTENSITIES).optional(),
    types: z.array(z.enum(EXERCISE_TYPES)).min(1).max(EXERCISE_TYPES.length).optional(),
    muscleGroupIds: z.array(positiveInt).min(1).max(20).optional(),
  })
  .strict()
  .refine((body) => Object.keys(body).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar.',
  });

// Listar: la URL trae todo como texto (?type=FUERZA&page=2), por eso se coacciona.
export const listExercisesQuerySchema = z.object({
  muscleGroupId: z.coerce.number().int().positive().optional(),
  type: z.enum(EXERCISE_TYPES).optional(),
  intensity: z.enum(EXERCISE_INTENSITIES).optional(),
  search: z.string().trim().min(1).max(100).optional(),
  sortBy: z
    .enum(EXERCISE_SORT_FIELDS)
    .optional()
    .describe('Campo de orden: id, name, description, intensity o date.'),
  sortOrder: z
    .enum(['asc', 'desc'])
    .optional()
    .describe('Dirección del orden: asc o desc.'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
