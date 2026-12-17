import type {
  CreateExerciseResult,
  DeleteExerciseResult,
  ExerciseFilters,
  ExerciseGateway,
  ExercisePage,
  ExercisePagination,
  NewExercise,
  UpdateExerciseResult,
} from '../../../application/gateways/exercises/exercise-gateway.js';
import type { Exercise, ExerciseData } from '../../../domain/entities/exercises/exercise.js';
import type { ExerciseDataSource, ExerciseRecord } from '../../data-sources/exercises/exercise-data-source.js';

export class ExerciseGatewayImpl implements ExerciseGateway {
  constructor(private readonly dataSource: ExerciseDataSource) {}

  async findById(exerciseId: number): Promise<Exercise | null> {
    const record = await this.dataSource.findById(exerciseId);
    return record ? toExercise(record) : null;
  }

  async findByIds(exerciseIds: readonly number[]): Promise<readonly Exercise[]> {
    const records = await this.dataSource.findByIds(exerciseIds);
    return records.map(toExercise);
  }

  async findAll(): Promise<readonly Exercise[]> {
    const records = await this.dataSource.findAll();
    return records.map(toExercise);
  }

  async findByName(name: string): Promise<Exercise | null> {
    const record = await this.dataSource.findByName(name);
    return record ? toExercise(record) : null;
  }

  async create(exercise: NewExercise): Promise<CreateExerciseResult> {
    const outcome = await this.dataSource.insert(exercise);
    if (outcome.status === 'duplicate') return { status: 'duplicate' };
    return { status: 'created', exercise: toExercise(outcome.record) };
  }

  async update(exerciseId: number, data: ExerciseData): Promise<UpdateExerciseResult> {
    const outcome = await this.dataSource.update(exerciseId, data);
    if (outcome.status === 'updated') {
      return { status: 'updated', exercise: toExercise(outcome.record) };
    }
    return { status: outcome.status };
  }

  delete(exerciseId: number): Promise<DeleteExerciseResult> {
    return this.dataSource.deleteById(exerciseId);
  }

  async search(filters: ExerciseFilters, { page, limit }: ExercisePagination): Promise<ExercisePage> {
    const { records, total } = await this.dataSource.findPage({
      ...filters,
      skip: (page - 1) * limit,
      take: limit,
    });
    return { exercises: records.map(toExercise), total };
  }
}

// Aquí se traduce del registro del almacenamiento a la entidad del dominio.
function toExercise(record: ExerciseRecord): Exercise {
  return {
    id: record.id,
    name: record.name,
    description: record.description,
    intensity: record.intensity,
    types: [...record.types],
    muscleGroupIds: [...record.muscleGroupIds],
    creatorId: record.creatorId,
    date: record.date,
  };
}
