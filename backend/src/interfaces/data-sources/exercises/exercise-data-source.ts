import type { ExerciseSortField } from '../../../application/gateways/exercises/exercise-gateway.js';
import type {
  ExerciseData,
  ExerciseIntensity,
  ExerciseTypeName,
} from '../../../domain/entities/exercises/exercise.js';

// Un ejercicio tal como lo entrega el almacenamiento.
export interface ExerciseRecord extends ExerciseData {
  readonly id: number;
  readonly creatorId: number;
  readonly date: Date;
}

export interface NewExerciseRecord extends ExerciseData {
  readonly creatorId: number;
}

export interface ExerciseQuery {
  readonly muscleGroupId?: number | undefined;
  readonly type?: ExerciseTypeName | undefined;
  readonly intensity?: ExerciseIntensity | undefined;
  readonly search?: string | undefined;
  readonly sortBy?: ExerciseSortField | undefined;
  readonly sortOrder?: 'asc' | 'desc' | undefined;
  readonly skip: number;
  readonly take: number;
}

export type InsertExerciseOutcome =
  | { readonly status: 'created'; readonly record: ExerciseRecord }
  | { readonly status: 'duplicate' };

export type UpdateExerciseOutcome =
  | { readonly status: 'updated'; readonly record: ExerciseRecord }
  | { readonly status: 'not-found' }
  | { readonly status: 'duplicate' };

export type DeleteExerciseOutcome = 'deleted' | 'not-found' | 'in-use';

export interface ExerciseDataSource {
  findById(exerciseId: number): Promise<ExerciseRecord | null>;
  findByIds(exerciseIds: readonly number[]): Promise<readonly ExerciseRecord[]>;
  findAll(): Promise<readonly ExerciseRecord[]>;
  findByName(name: string): Promise<ExerciseRecord | null>; // sin distinguir mayúsculas
  insert(record: NewExerciseRecord): Promise<InsertExerciseOutcome>;
  update(exerciseId: number, data: ExerciseData): Promise<UpdateExerciseOutcome>;
  deleteById(exerciseId: number): Promise<DeleteExerciseOutcome>;
  findPage(query: ExerciseQuery): Promise<{ records: readonly ExerciseRecord[]; total: number }>;
}
