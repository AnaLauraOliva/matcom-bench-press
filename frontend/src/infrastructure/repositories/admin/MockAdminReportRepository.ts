import type {
  AdminReportRepository,
} from '../../../application/ports/AdminReportRepository'
import type {
  AdjustmentPerformanceReport,
  ExerciseAbandonmentReport,
  GeneratedRoutinesReport,
  IntensityPerformanceReport,
  ReportValidator,
  RoutineComparisonReport,
  RoutinePerformanceReport,
  TopExercisesReport,
  ValidationsReport,
} from '../../../domain/entities/AdminReports'

const PROGRAM = { id: 1, name: 'Hipertrofia' }
const VALIDATORS: ReportValidator[] = [
  { id: 4, name: 'María González' },
  { id: 5, name: 'Satoru Gojo' },
]

/** Datos de ejemplo para explorar el panel sin backend. */
export class MockAdminReportRepository implements AdminReportRepository {
  async getValidators(): Promise<ReportValidator[]> {
    return VALIDATORS
  }

  async getGeneratedRoutines(
    programId: number,
  ): Promise<GeneratedRoutinesReport> {
    return {
      program: { ...PROGRAM, id: programId || PROGRAM.id },
      total: 2,
      routines: [
        {
          routineId: 1,
          routineName: 'Fuerza cuerpo completo',
          creatorId: 3,
          creatorName: 'Carlos Pérez',
          date: '2026-12-10T00:00:00.000Z',
          parameters: {
            strength: 4,
            cardio: 2,
            flexibility: 1,
            exercisesNumber: 8,
          },
        },
        {
          routineId: 2,
          routineName: 'Circuito metabólico',
          creatorId: 5,
          creatorName: 'Satoru Gojo',
          date: '2026-12-01T00:00:00.000Z',
          parameters: {
            strength: 2,
            cardio: 4,
            flexibility: 2,
            exercisesNumber: 6,
          },
        },
      ],
    }
  }

  async getTopExercises(): Promise<TopExercisesReport> {
    return {
      program: PROGRAM,
      totalFinalRoutines: 4,
      exercises: [
        {
          rank: 1,
          exerciseId: 5,
          name: 'Press de banca',
          intensity: 'ALTA',
          muscleGroups: [{ id: 1, name: 'Pectorales' }],
          routinesCount: 4,
          usagePercentage: 100,
        },
        {
          rank: 2,
          exerciseId: 8,
          name: 'Remo con barra',
          intensity: 'MEDIA',
          muscleGroups: [{ id: 2, name: 'Espalda' }],
          routinesCount: 3,
          usagePercentage: 75,
        },
      ],
      byIntensity: [],
      summary: {
        usageByIntensity: [
          { intensity: 'MEDIA', uses: 3, percentage: 42.9 },
          { intensity: 'ALTA', uses: 4, percentage: 57.1 },
        ],
      },
    }
  }

  async getValidations(): Promise<ValidationsReport> {
    return {
      validator: VALIDATORS[0],
      total: 2,
      validations: [
        {
          validationId: 1,
          routineId: 1,
          routineName: 'Fuerza cuerpo completo',
          programs: [PROGRAM],
          state: 'Aprobada',
          validationDate: '2026-12-11T00:00:00.000Z',
          observations: 'Ejercicios bien distribuidos.',
        },
        {
          validationId: 2,
          routineId: 2,
          routineName: 'Circuito metabólico',
          programs: [PROGRAM],
          state: 'Rechazada',
          validationDate: '2026-12-09T00:00:00.000Z',
          observations: 'Falta movilidad.',
        },
      ],
      summary: { approved: 1, rejected: 1 },
    }
  }

  async getRoutinePerformance(): Promise<RoutinePerformanceReport> {
    return {
      summary: {
        totalRoutines: 2,
        totalSessions: 8,
        totalClients: 4,
        averageCompletionRate: 83.3,
        byIntensity: [
          {
            intensity: 'BAJA',
            plannedExecutions: 16,
            completedExecutions: 13,
            completionRate: 81.25,
          },
          {
            intensity: 'ALTA',
            plannedExecutions: 32,
            completedExecutions: 27,
            completionRate: 84.38,
          },
        ],
      },
      routines: [
        {
          routineId: 1,
          routineName: 'Fuerza cuerpo completo',
          programs: [PROGRAM],
          sessions: 8,
          clientCount: 4,
          averageCompletionRate: 83.3,
        },
      ],
      comparison: [
        {
          routineId: 1,
          routineName: 'Fuerza cuerpo completo',
          sessions: 8,
          averageCompletionRate: 83.3,
        },
      ],
    }
  }

  async getRoutineComparison(
    ids: readonly number[],
  ): Promise<RoutineComparisonReport> {
    return {
      routines: ids.slice(0, 5).map((id) => ({
        id,
        name: `Rutina ${id}`,
        programs: [PROGRAM],
        exerciseCount: 6,
        intensityDistribution: [
          { intensity: 'Medio', exercises: 4, percentage: 66.7 },
          { intensity: 'Alto', exercises: 2, percentage: 33.3 },
        ],
        muscleGroupDistribution: [
          { muscleGroupId: 1, name: 'Pectorales', exercises: 3, percentage: 50 },
          { muscleGroupId: 2, name: 'Espalda', exercises: 3, percentage: 50 },
        ],
        criteria: [
          {
            code: 'EXERCISE_COUNT',
            name: 'Cantidad de ejercicios coherente',
            status: 'MET',
          },
        ],
        balance: { criteriaMet: 1, criteriaEvaluated: 1, balanced: true },
      })),
      comparison: {
        balanceRanking: ids.slice(0, 5).map((id) => ({
          routineId: id,
          criteriaMet: 1,
          criteriaEvaluated: 1,
          balanced: true,
        })),
      },
    }
  }

  async getIntensityPerformance(): Promise<IntensityPerformanceReport> {
    return {
      programs: [
        {
          programId: 1,
          programName: 'Hipertrofia',
          sessions: 4,
          clients: 1,
          correlation: {
            coefficient: -0.982,
            strength: 'FUERTE',
            direction: 'NEGATIVA',
          },
          byIntensity: [
            {
              intensity: 'BAJA',
              level: 1,
              averagePerformance: 100,
              plannedExercises: 4,
              completedExercises: 4,
            },
            {
              intensity: 'ALTA',
              level: 3,
              averagePerformance: 25,
              plannedExercises: 4,
              completedExercises: 1,
            },
          ],
        },
      ],
      comparison: [
        {
          programId: 1,
          programName: 'Hipertrofia',
          coefficient: -0.982,
        },
      ],
    }
  }

  async getExerciseAbandonment(): Promise<ExerciseAbandonmentReport> {
    return {
      period: { months: 1, cutoffDate: '2026-11-15T00:00:00.000Z' },
      summary: { exercisesAnalyzed: 2, abandonmentRate: 40 },
      exercises: [
        {
          rank: 1,
          exerciseId: 5,
          name: 'Press de banca',
          creator: { id: 3, name: 'Carlos Pérez' },
          programs: [PROGRAM],
          assignedClients: 5,
          abandonedClients: 3,
          abandonmentRate: 60,
        },
      ],
    }
  }

  async getAdjustmentPerformance(): Promise<AdjustmentPerformanceReport> {
    return {
      rows: [
        {
          clientId: 9,
          clientName: 'Ana Pérez',
          locationName: 'Sede Centro',
          programName: 'Hipertrofia',
          adjustmentRequests: 1,
          clientAverage: 50,
          locationAverage: 70,
          difference: -20,
          status: 'POR_DEBAJO',
        },
      ],
      summary: { total: 1, above: 0, equal: 0, below: 1, noData: 0 },
    }
  }
}
