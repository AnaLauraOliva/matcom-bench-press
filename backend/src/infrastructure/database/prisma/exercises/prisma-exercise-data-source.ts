import type { ExerciseData, ExerciseIntensity, ExerciseTypeName } from '../../../../domain/entities/exercises/exercise.js';
import type {
  DeleteExerciseOutcome,
  ExerciseDataSource,
  ExerciseQuery,
  ExerciseRecord,
  InsertExerciseOutcome,
  NewExerciseRecord,
  UpdateExerciseOutcome,
} from '../../../../interfaces/data-sources/exercises/exercise-data-source.js';
import type { PrismaClient } from '../prisma-client.js';

// Un ejercicio se guarda en 3 tablas: Ejercicio, Clasificacion_por_Tipo y
// Clasificacion_por_Grupo_Muscular. Con este include se leen juntas.
const EXERCISE_INCLUDE = {
  classificationByType: { include: { type: true } },
  classificationByMuscleGroups: true,
} as const;

// Forma de la fila que devuelve Prisma con ese include.
interface ExerciseRow {
  readonly idExercise: number;
  readonly name: string;
  readonly description: string;
  readonly intensity: ExerciseIntensity;
  readonly date: Date;
  readonly idCreator: number;
  readonly classificationByType: ReadonlyArray<{ readonly type: { readonly name: ExerciseTypeName } }>;
  readonly classificationByMuscleGroups: ReadonlyArray<{ readonly idGroup: number }>;
}

interface ExerciseWhere {
  intensity?: ExerciseIntensity;
  name?: { contains: string; mode: 'insensitive' };
  classificationByMuscleGroups?: { some: { idGroup: number } };
  classificationByType?: { some: { type: { name: ExerciseTypeName } } };
}

// Se traducen los nombres del esquema a los campos neutrales del registro.
function toRecord(row: ExerciseRow): ExerciseRecord {
  return {
    id: row.idExercise,
    name: row.name,
    description: row.description,
    intensity: row.intensity,
    types: row.classificationByType.map((link) => link.type.name),
    muscleGroupIds: row.classificationByMuscleGroups.map((link) => link.idGroup),
    creatorId: row.idCreator,
    date: row.date,
  };
}

// Detecta errores de Prisma por su código, sin importar clases del cliente generado.
function hasPrismaCode(error: unknown, code: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: unknown }).code === code
  );
}

export class PrismaExerciseDataSource implements ExerciseDataSource {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(exerciseId: number): Promise<ExerciseRecord | null> {
    const row = await this.prisma.exercise.findUnique({
      where: { idExercise: exerciseId },
      include: EXERCISE_INCLUDE,
    });
    return row ? toRecord(row) : null;
  }

  async findByIds(exerciseIds: readonly number[]): Promise<ExerciseRecord[]> {
    const ids = [...new Set(exerciseIds)];
    if (ids.length === 0) return [];
    const rows = await this.prisma.exercise.findMany({
      where: { idExercise: { in: ids } },
      include: EXERCISE_INCLUDE,
    });
    return rows.map(toRecord);
  }

  async findAll(): Promise<ExerciseRecord[]> {
    const rows = await this.prisma.exercise.findMany({
      include: EXERCISE_INCLUDE,
      orderBy: { idExercise: 'asc' },
    });
    return rows.map(toRecord);
  }

  async findByName(name: string): Promise<ExerciseRecord | null> {
    const row = await this.prisma.exercise.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } },
      include: EXERCISE_INCLUDE,
    });
    return row ? toRecord(row) : null;
  }

  async insert(record: NewExerciseRecord): Promise<InsertExerciseOutcome> {
    const typeIds = await this.resolveTypeIds(record.types);
    try {
      // Escritura anidada: Prisma crea el ejercicio y sus clasificaciones en una sola operación.
      const row = await this.prisma.exercise.create({
        data: {
          name: record.name,
          description: record.description,
          intensity: record.intensity,
          idCreator: record.creatorId,
          classificationByType: { create: typeIds.map((idType) => ({ idType })) },
          classificationByMuscleGroups: {
            create: record.muscleGroupIds.map((idGroup) => ({ idGroup })),
          },
        },
        include: EXERCISE_INCLUDE,
      });
      return { status: 'created', record: toRecord(row) };
    } catch (error) {
      // P2002: ya existe una fila con ese nombre o esa descripción (ambos son únicos).
      if (hasPrismaCode(error, 'P2002')) return { status: 'duplicate' };
      throw error;
    }
  }

  async update(exerciseId: number, data: ExerciseData): Promise<UpdateExerciseOutcome> {
    const typeIds = await this.resolveTypeIds(data.types);
    try {
      // Una sola transacción: se borran las clasificaciones viejas y se escribe todo lo nuevo.
      const [, , row] = await this.prisma.$transaction([
        this.prisma.classificationByType.deleteMany({ where: { idExercise: exerciseId } }),
        this.prisma.classificationByMuscleGroup.deleteMany({ where: { idExercise: exerciseId } }),
        this.prisma.exercise.update({
          where: { idExercise: exerciseId },
          data: {
            name: data.name,
            description: data.description,
            intensity: data.intensity,
            classificationByType: { create: typeIds.map((idType) => ({ idType })) },
            classificationByMuscleGroups: {
              create: data.muscleGroupIds.map((idGroup) => ({ idGroup })),
            },
          },
          include: EXERCISE_INCLUDE,
        }),
      ]);
      return { status: 'updated', record: toRecord(row) };
    } catch (error) {
      if (hasPrismaCode(error, 'P2025')) return { status: 'not-found' };
      if (hasPrismaCode(error, 'P2002')) return { status: 'duplicate' };
      throw error;
    }
  }

  async deleteById(exerciseId: number): Promise<DeleteExerciseOutcome> {
    const exists = await this.prisma.exercise.count({ where: { idExercise: exerciseId } });
    if (exists === 0) return 'not-found';

    // Un ejercicio que está en alguna rutina no se puede eliminar.
    const usedInRoutines = await this.prisma.includesExercise.count({
      where: { idExercise: exerciseId },
    });
    if (usedInRoutines > 0) return 'in-use';

    try {
      await this.prisma.$transaction([
        this.prisma.classificationByType.deleteMany({ where: { idExercise: exerciseId } }),
        this.prisma.classificationByMuscleGroup.deleteMany({ where: { idExercise: exerciseId } }),
        this.prisma.exercise.deleteMany({ where: { idExercise: exerciseId } }),
      ]);
      return 'deleted';
    } catch (error) {
      // P2003: justo ahora una rutina empezó a usarlo.
      if (hasPrismaCode(error, 'P2003')) return 'in-use';
      throw error;
    }
  }

  async findPage(query: ExerciseQuery): Promise<{ records: ExerciseRecord[]; total: number }> {
    const where: ExerciseWhere = {};
    if (query.intensity) where.intensity = query.intensity;
    if (query.search) where.name = { contains: query.search, mode: 'insensitive' };
    if (query.muscleGroupId !== undefined) {
      where.classificationByMuscleGroups = { some: { idGroup: query.muscleGroupId } };
    }
    if (query.type) where.classificationByType = { some: { type: { name: query.type } } };

    const sortOrder = query.sortOrder ?? 'asc';
    const orderBy =
      query.sortBy === 'id'
        ? [{ idExercise: sortOrder }]
        : query.sortBy === 'description'
          ? [{ description: sortOrder }, { idExercise: 'asc' as const }]
          : query.sortBy === 'intensity'
            ? [{ intensity: sortOrder }, { idExercise: 'asc' as const }]
            : query.sortBy === 'date'
              ? [{ date: sortOrder }, { idExercise: 'asc' as const }]
              : [{ name: sortOrder }, { idExercise: 'asc' as const }];

    const [rows, total] = await Promise.all([
      this.prisma.exercise.findMany({
        where,
        include: EXERCISE_INCLUDE,
        orderBy,
        skip: query.skip,
        take: query.take,
      }),
      this.prisma.exercise.count({ where }),
    ]);
    return { records: rows.map(toRecord), total };
  }

  // Los tipos se guardan por id en Tipo_Ejercicio; aquí se traduce nombre -> id.
  private async resolveTypeIds(names: readonly ExerciseTypeName[]): Promise<number[]> {
    const rows = await this.prisma.exerciseType.findMany({
      where: { name: { in: [...names] } },
      select: { idType: true },
    });
    if (rows.length !== names.length) {
      throw new Error('Faltan filas en Tipo_Ejercicio: ¿se ejecutó el seed?');
    }
    return rows.map((row) => row.idType);
  }
}
