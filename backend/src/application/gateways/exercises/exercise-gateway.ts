import type {
  Exercise,
  ExerciseData,
  ExerciseIntensity,
  ExerciseTypeName,
} from '../../../domain/entities/exercises/exercise.js';

export const EXERCISE_SORT_FIELDS = [
  'id',
  'name',
  'description',
  'intensity',
  'date',
] as const;
export type ExerciseSortField = (typeof EXERCISE_SORT_FIELDS)[number];

export interface ExerciseFilters {
  readonly muscleGroupId?: number | undefined;
  readonly type?: ExerciseTypeName | undefined;
  readonly intensity?: ExerciseIntensity | undefined;
  readonly search?: string | undefined; // parte del nombre, sin distinguir mayúsculas
  readonly sortBy?: ExerciseSortField | undefined;
  readonly sortOrder?: 'asc' | 'desc' | undefined;
}

export interface ExercisePagination {
  readonly page: number; // empieza en 1
  readonly limit: number;
}

export interface ExercisePage {
  readonly exercises: readonly Exercise[];
  readonly total: number;
}

export interface NewExercise extends ExerciseData {
  readonly creatorId: number;
}

// Resultados explícitos: los casos esperables no se lanzan, se devuelven.
export type CreateExerciseResult =
  | { readonly status: 'created'; readonly exercise: Exercise }
  | { readonly status: 'duplicate' };

export type UpdateExerciseResult =
  | { readonly status: 'updated'; readonly exercise: Exercise }
  | { readonly status: 'not-found' }
  | { readonly status: 'duplicate' };

export type DeleteExerciseResult = 'deleted' | 'not-found' | 'in-use';

// Contrato de acceso al banco de ejercicios. Quien lo implemente decide cómo se guardan.
export interface ExerciseGateway {
  findById(exerciseId: number): Promise<Exercise | null>;
  findByIds(exerciseIds: readonly number[]): Promise<readonly Exercise[]>;
  findAll(): Promise<readonly Exercise[]>;
  findByName(name: string): Promise<Exercise | null>; // sin distinguir mayúsculas
  create(exercise: NewExercise): Promise<CreateExerciseResult>;
  update(exerciseId: number, data: ExerciseData): Promise<UpdateExerciseResult>;
  delete(exerciseId: number): Promise<DeleteExerciseResult>;
  search(filters: ExerciseFilters, pagination: ExercisePagination): Promise<ExercisePage>;
}
