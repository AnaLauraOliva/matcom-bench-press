export const EXERCISE_TYPES = ['FUERZA', 'CARDIO', 'FLEXIBILIDAD'] as const;
export type ExerciseTypeName = (typeof EXERCISE_TYPES)[number];

export const EXERCISE_INTENSITIES = ['BAJA', 'MEDIA', 'ALTA'] as const;
export type ExerciseIntensity = (typeof EXERCISE_INTENSITIES)[number];

export const EXERCISE_NAME_MIN_LENGTH = 2;
export const EXERCISE_NAME_MAX_LENGTH = 100;
export const EXERCISE_DESCRIPTION_MAX_LENGTH = 1000;

// Los datos que describen un ejercicio (lo que un entrenador escribe).
export interface ExerciseData {
  readonly name: string;
  readonly description: string;
  readonly intensity: ExerciseIntensity;
  readonly types: readonly ExerciseTypeName[];
  readonly muscleGroupIds: readonly number[];
}

// Un ejercicio ya guardado.
export interface Exercise extends ExerciseData {
  readonly id: number;
  readonly creatorId: number;
  readonly date: Date; // fecha de creación
}

// Cambios parciales al editar un ejercicio.
export type ExerciseChanges = Partial<ExerciseData>;
