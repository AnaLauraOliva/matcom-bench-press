import type {
  Exercise,
  ExerciseIntensity,
  ExerciseTypeName,
} from '../../../domain/entities/exercises/exercise.js';

export interface ExerciseResponse {
  readonly id: number;
  readonly name: string;
  readonly description: string;
  readonly intensity: ExerciseIntensity;
  readonly types: readonly ExerciseTypeName[];
  readonly muscleGroupIds: readonly number[];
  readonly date: Date;
  readonly creatorId: number;
}

// Copia campo por campo: lo que no está aquí, no puede salir hacia el front.
export function toExerciseResponse(exercise: Exercise): ExerciseResponse {
  return {
    id: exercise.id,
    name: exercise.name,
    description: exercise.description,
    intensity: exercise.intensity,
    types: [...exercise.types],
    muscleGroupIds: [...exercise.muscleGroupIds],
    date: exercise.date,
    creatorId: exercise.creatorId,
  };
}
