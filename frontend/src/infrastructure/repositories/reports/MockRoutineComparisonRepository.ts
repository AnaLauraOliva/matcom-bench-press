import type { RoutineComparisonRepository } from '../../../application/ports/RoutineComparisonRepository'
import type {
  ComparedRoutine,
  ComparisonProgramRoutine,
  RoutineComparison,
  RoutineComparisonPdf,
} from '../../../domain/entities/RoutineComparison'

const ROUTINES_BY_PROGRAM: Record<number, ComparisonProgramRoutine[]> = {
  1: [
    { id: 1, name: 'Fuerza · Tren superior' },
    { id: 2, name: 'Empuje y tracción' },
    { id: 3, name: 'Hipertrofia · Tren inferior' },
  ],
  2: [
    { id: 4, name: 'Circuito metabólico' },
    { id: 5, name: 'Resistencia aeróbica' },
  ],
}

const COMPARED_ROUTINES: Record<number, ComparedRoutine> = {
  1: {
    id: 1,
    name: 'Fuerza · Tren superior',
    programs: [{ id: 1, name: 'Hipertrofia inicial' }],
    validationStatus: 'Aprobada',
    declaredParameters: {
      exercisesNumber: 6,
      strength: 0.8,
      cardio: 0.1,
      flexibility: 0.1,
    },
    exerciseCount: 6,
    muscleGroupDistribution: [
      { muscleGroupId: 1, name: 'Pecho', exercises: 3, percentage: 50 },
      { muscleGroupId: 2, name: 'Espalda', exercises: 2, percentage: 33 },
      { muscleGroupId: 3, name: 'Hombros', exercises: 1, percentage: 17 },
    ],
    intensityDistribution: [
      { intensity: 'Alto', exercises: 3, percentage: 50 },
      { intensity: 'Medio', exercises: 2, percentage: 33 },
      { intensity: 'Bajo', exercises: 1, percentage: 17 },
    ],
    typeProportions: [
      { type: 'FUERZA', declaredPercentage: 80, exercisesOfType: 6 },
      { type: 'CARDIO', declaredPercentage: 10, exercisesOfType: 1 },
      { type: 'FLEXIBILIDAD', declaredPercentage: 10, exercisesOfType: 1 },
    ],
    criteria: [
      {
        code: 'EXERCISE_COUNT',
        name: 'Cantidad de ejercicios coherente',
        status: 'MET',
        message: 'La rutina tiene los 6 ejercicios declarados.',
      },
      {
        code: 'TYPE_PROPORTIONS',
        name: 'Proporción por tipo sostenible',
        status: 'MET',
        message: 'Los tipos declarados cubren los ejercicios.',
      },
      {
        code: 'MUSCLE_COVERAGE',
        name: 'Cobertura de grupos musculares',
        status: 'MET',
        message: 'Cubre todos los grupos del programa.',
      },
      {
        code: 'MUSCLE_BALANCE',
        name: 'Reparto sin grupo dominante',
        status: 'NOT_MET',
        message: 'Pecho concentra el 50 % de las asignaciones.',
      },
      {
        code: 'INTENSITY_BALANCE',
        name: 'Carga de intensidad controlada',
        status: 'MET',
        message: 'La intensidad alta no supera el límite.',
      },
    ],
    balance: { criteriaMet: 4, criteriaEvaluated: 5, balanced: false },
  },
  2: {
    id: 2,
    name: 'Empuje y tracción',
    programs: [{ id: 1, name: 'Hipertrofia inicial' }],
    validationStatus: 'Pendiente',
    declaredParameters: {
      exercisesNumber: 5,
      strength: 0.7,
      cardio: 0.2,
      flexibility: 0.1,
    },
    exerciseCount: 5,
    muscleGroupDistribution: [
      { muscleGroupId: 1, name: 'Pecho', exercises: 2, percentage: 40 },
      { muscleGroupId: 2, name: 'Espalda', exercises: 2, percentage: 40 },
      { muscleGroupId: 3, name: 'Hombros', exercises: 1, percentage: 20 },
    ],
    intensityDistribution: [
      { intensity: 'Alto', exercises: 1, percentage: 20 },
      { intensity: 'Medio', exercises: 3, percentage: 60 },
      { intensity: 'Bajo', exercises: 1, percentage: 20 },
    ],
    typeProportions: [
      { type: 'FUERZA', declaredPercentage: 70, exercisesOfType: 5 },
      { type: 'CARDIO', declaredPercentage: 20, exercisesOfType: 1 },
      { type: 'FLEXIBILIDAD', declaredPercentage: 10, exercisesOfType: 1 },
    ],
    criteria: [
      {
        code: 'EXERCISE_COUNT',
        name: 'Cantidad de ejercicios coherente',
        status: 'MET',
        message: 'La rutina tiene los 5 ejercicios declarados.',
      },
      {
        code: 'TYPE_PROPORTIONS',
        name: 'Proporción por tipo sostenible',
        status: 'MET',
        message: 'Los tipos declarados cubren los ejercicios.',
      },
      {
        code: 'MUSCLE_COVERAGE',
        name: 'Cobertura de grupos musculares',
        status: 'MET',
        message: 'Cubre todos los grupos del programa.',
      },
      {
        code: 'MUSCLE_BALANCE',
        name: 'Reparto sin grupo dominante',
        status: 'MET',
        message: 'Ningún grupo concentra más de la mitad.',
      },
      {
        code: 'INTENSITY_BALANCE',
        name: 'Carga de intensidad controlada',
        status: 'MET',
        message: 'La intensidad alta no supera el límite.',
      },
    ],
    balance: { criteriaMet: 5, criteriaEvaluated: 5, balanced: true },
  },
  3: {
    id: 3,
    name: 'Hipertrofia · Tren inferior',
    programs: [{ id: 1, name: 'Hipertrofia inicial' }],
    validationStatus: 'Pendiente',
    declaredParameters: {
      exercisesNumber: 6,
      strength: 0.75,
      cardio: 0.1,
      flexibility: 0.15,
    },
    exerciseCount: 6,
    muscleGroupDistribution: [
      { muscleGroupId: 4, name: 'Piernas', exercises: 5, percentage: 83 },
      { muscleGroupId: 2, name: 'Espalda', exercises: 1, percentage: 17 },
    ],
    intensityDistribution: [
      { intensity: 'Alto', exercises: 4, percentage: 67 },
      { intensity: 'Medio', exercises: 2, percentage: 33 },
    ],
    typeProportions: [
      { type: 'FUERZA', declaredPercentage: 75, exercisesOfType: 6 },
      { type: 'CARDIO', declaredPercentage: 10, exercisesOfType: 1 },
      { type: 'FLEXIBILIDAD', declaredPercentage: 15, exercisesOfType: 1 },
    ],
    criteria: [
      {
        code: 'EXERCISE_COUNT',
        name: 'Cantidad de ejercicios coherente',
        status: 'MET',
        message: 'La rutina tiene los 6 ejercicios declarados.',
      },
      {
        code: 'TYPE_PROPORTIONS',
        name: 'Proporción por tipo sostenible',
        status: 'MET',
        message: 'Los tipos declarados cubren los ejercicios.',
      },
      {
        code: 'MUSCLE_COVERAGE',
        name: 'Cobertura de grupos musculares',
        status: 'NOT_EVALUABLE',
        message: 'El programa no tiene grupos musculares cargados.',
      },
      {
        code: 'MUSCLE_BALANCE',
        name: 'Reparto sin grupo dominante',
        status: 'NOT_MET',
        message: 'Piernas concentra el 83 % de las asignaciones.',
      },
      {
        code: 'INTENSITY_BALANCE',
        name: 'Carga de intensidad controlada',
        status: 'MET',
        message: 'La intensidad alta no supera el límite.',
      },
    ],
    balance: { criteriaMet: 3, criteriaEvaluated: 4, balanced: false },
  },
  4: {
    id: 4,
    name: 'Circuito metabólico',
    programs: [{ id: 2, name: 'Resistencia general' }],
    validationStatus: 'Aprobada',
    declaredParameters: {
      exercisesNumber: 6,
      strength: 0.2,
      cardio: 0.65,
      flexibility: 0.15,
    },
    exerciseCount: 6,
    muscleGroupDistribution: [
      { muscleGroupId: 4, name: 'Piernas', exercises: 3, percentage: 50 },
      { muscleGroupId: 1, name: 'Pecho', exercises: 2, percentage: 33 },
      { muscleGroupId: 5, name: 'Core', exercises: 1, percentage: 17 },
    ],
    intensityDistribution: [
      { intensity: 'Alto', exercises: 2, percentage: 33 },
      { intensity: 'Medio', exercises: 3, percentage: 50 },
      { intensity: 'Bajo', exercises: 1, percentage: 17 },
    ],
    typeProportions: [
      { type: 'FUERZA', declaredPercentage: 20, exercisesOfType: 2 },
      { type: 'CARDIO', declaredPercentage: 65, exercisesOfType: 5 },
      { type: 'FLEXIBILIDAD', declaredPercentage: 15, exercisesOfType: 2 },
    ],
    criteria: [],
    balance: { criteriaMet: 0, criteriaEvaluated: 0, balanced: false },
  },
  5: {
    id: 5,
    name: 'Resistencia aeróbica',
    programs: [{ id: 2, name: 'Resistencia general' }],
    validationStatus: 'Aprobada',
    declaredParameters: {
      exercisesNumber: 5,
      strength: 0.25,
      cardio: 0.6,
      flexibility: 0.15,
    },
    exerciseCount: 5,
    muscleGroupDistribution: [
      { muscleGroupId: 4, name: 'Piernas', exercises: 4, percentage: 80 },
      { muscleGroupId: 5, name: 'Core', exercises: 1, percentage: 20 },
    ],
    intensityDistribution: [
      { intensity: 'Alto', exercises: 1, percentage: 20 },
      { intensity: 'Medio', exercises: 2, percentage: 40 },
      { intensity: 'Bajo', exercises: 2, percentage: 40 },
    ],
    typeProportions: [
      { type: 'FUERZA', declaredPercentage: 25, exercisesOfType: 1 },
      { type: 'CARDIO', declaredPercentage: 60, exercisesOfType: 5 },
      { type: 'FLEXIBILIDAD', declaredPercentage: 15, exercisesOfType: 1 },
    ],
    criteria: [],
    balance: { criteriaMet: 0, criteriaEvaluated: 0, balanced: false },
  },
}

function buildComparison(routines: readonly ComparedRoutine[]): RoutineComparison {
  const routinesById = new Map(routines.map((routine) => [routine.id, routine]))

  const muscleGroupIds = [
    ...new Set(
      routines.flatMap((routine) =>
        routine.muscleGroupDistribution.map((item) => item.muscleGroupId),
      ),
    ),
  ]
  const muscleGroups = muscleGroupIds.map((muscleGroupId) => {
    const name =
      routines
        .flatMap((routine) => routine.muscleGroupDistribution)
        .find((item) => item.muscleGroupId === muscleGroupId)?.name ?? ''
    return {
      muscleGroupId,
      name,
      percentages: routines.map((routine) => ({
        routineId: routine.id,
        percentage:
          routine.muscleGroupDistribution.find(
            (item) => item.muscleGroupId === muscleGroupId,
          )?.percentage ?? 0,
      })),
    }
  })

  const intensities = (['Bajo', 'Medio', 'Alto'] as const).map((intensity) => ({
    intensity,
    percentages: routines.map((routine) => ({
      routineId: routine.id,
      percentage:
        routine.intensityDistribution.find((item) => item.intensity === intensity)
          ?.percentage ?? 0,
    })),
  }))

  const criterionCodes = [
    ...new Set(
      routines.flatMap((routine) => routine.criteria.map((item) => item.code)),
    ),
  ]
  const criteria = criterionCodes.map((code) => {
    const name =
      routines
        .flatMap((routine) => routine.criteria)
        .find((item) => item.code === code)?.name ?? code
    return {
      code,
      name,
      results: routines.map((routine) => ({
        routineId: routine.id,
        status:
          routinesById
            .get(routine.id)
            ?.criteria.find((item) => item.code === code)?.status ??
          'NOT_EVALUABLE',
      })),
    }
  })

  const balanceRanking = [...routines]
    .map((routine) => ({
      routineId: routine.id,
      criteriaMet: routine.balance.criteriaMet,
      criteriaEvaluated: routine.balance.criteriaEvaluated,
      balanced: routine.balance.balanced,
    }))
    .sort((a, b) => b.criteriaMet - a.criteriaMet)

  return {
    routines: [...routines],
    comparison: { muscleGroups, intensities, criteria, balanceRanking },
  }
}

/** Datos de demostración de la comparación de rutinas, sin backend. */
export class MockRoutineComparisonRepository
  implements RoutineComparisonRepository
{
  async compare(routineIds: readonly number[]): Promise<RoutineComparison> {
    return buildComparison(
      routineIds
        .map((id) => COMPARED_ROUTINES[id])
        .filter((routine): routine is ComparedRoutine => routine !== undefined),
    )
  }

  async exportPdf(): Promise<RoutineComparisonPdf> {
    return {
      content: new Blob(['PDF de demostración'], { type: 'application/pdf' }),
      fileName: 'reporte-comparacion-rutinas.pdf',
    }
  }

  async getProgramRoutines(
    programId: number,
  ): Promise<ComparisonProgramRoutine[]> {
    return ROUTINES_BY_PROGRAM[programId] ?? []
  }
}
