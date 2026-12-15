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

  async getTopExercises(programId: number): Promise<TopExercisesReport> {
    const press = {
      rank: 1,
      exerciseId: 5,
      name: 'Press de banca',
      intensity: 'ALTA',
      muscleGroups: [{ id: 1, name: 'Pectorales' }],
      routinesCount: 4,
      usagePercentage: 100,
    }
    const row = {
      rank: 2,
      exerciseId: 8,
      name: 'Remo con barra',
      intensity: 'MEDIA',
      muscleGroups: [{ id: 2, name: 'Espalda' }],
      routinesCount: 3,
      usagePercentage: 75,
    }

    return {
      program: {
        programId: programId || PROGRAM.id,
        name: PROGRAM.name,
        description: 'Programa orientado al desarrollo muscular.',
        objective: 'Hipertrofia',
        active: true,
        routineCount: 6,
        enrolledClientsCount: 12,
        attends: false,
      },
      totalFinalRoutines: 4,
      exercises: [press, row],
      byIntensity: [
        {
          intensity: 'MEDIA',
          distinctExercises: 1,
          totalUses: 3,
          exercises: [{ ...row, rank: 1 }],
        },
        {
          intensity: 'ALTA',
          distinctExercises: 1,
          totalUses: 4,
          exercises: [press],
        },
      ],
      byMuscleGroup: [
        {
          muscleGroupId: 1,
          name: 'Pectorales',
          distinctExercises: 1,
          totalUses: 4,
          exercises: [press],
        },
        {
          muscleGroupId: 2,
          name: 'Espalda',
          distinctExercises: 1,
          totalUses: 3,
          exercises: [{ ...row, rank: 1 }],
        },
      ],
      summary: {
        totalFinalRoutines: 4,
        distinctExercises: 2,
        totalUses: 7,
        usageByIntensity: [
          { intensity: 'MEDIA', exercises: 1, uses: 3, percentage: 42.9 },
          { intensity: 'ALTA', exercises: 1, uses: 4, percentage: 57.1 },
        ],
        usageByMuscleGroup: [
          {
            muscleGroupId: 1,
            name: 'Pectorales',
            exercises: 1,
            uses: 4,
            percentage: 57.1,
          },
          {
            muscleGroupId: 2,
            name: 'Espalda',
            exercises: 1,
            uses: 3,
            percentage: 42.9,
          },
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
      summary: {
        total: 2,
        approved: 1,
        rejected: 1,
        byMonth: [{ month: '2026-12', approved: 1, rejected: 1 }],
      },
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
            level: 1,
            plannedExecutions: 16,
            completedExecutions: 13,
            completionRate: 81.25,
          },
          {
            intensity: 'ALTA',
            level: 3,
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
          exerciseCount: 6,
          plannedExercises: 48,
          completedExercises: 40,
          averageCompletionRate: 83.3,
        },
      ],
      comparison: [
        {
          routineId: 1,
          routineName: 'Fuerza cuerpo completo',
          programs: [PROGRAM],
          sessions: 8,
          clientCount: 4,
          exerciseCount: 6,
          averageCompletionRate: 83.3,
          byIntensity: [
            { intensity: 'BAJA', level: 1, completionRate: 81.25 },
            { intensity: 'ALTA', level: 3, completionRate: 84.38 },
          ],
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
        validationStatus: 'Aprobada',
        declaredParameters: {
          exercisesNumber: 6,
          strength: 0.67,
          cardio: 0.33,
          flexibility: 0,
        },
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
            message: 'Contiene 6 ejercicios, igual que lo declarado.',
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
            dataPoints: 2,
            explanation: 'A mayor intensidad, el rendimiento tiende a bajar.',
          },
          byIntensity: [
            {
              intensity: 'BAJA',
              level: 1,
              clients: 1,
              plannedExercises: 4,
              completedExercises: 4,
              averagePerformance: 100,
            },
            {
              intensity: 'ALTA',
              level: 3,
              clients: 1,
              plannedExercises: 4,
              completedExercises: 1,
              averagePerformance: 25,
            },
          ],
          points: [
            {
              clientId: 9,
              clientName: 'Ana Pérez',
              intensity: 'BAJA',
              level: 1,
              performance: 100,
            },
            {
              clientId: 9,
              clientName: 'Ana Pérez',
              intensity: 'ALTA',
              level: 3,
              performance: 25,
            },
          ],
        },
      ],
      comparison: [
        {
          programId: 1,
          programName: 'Hipertrofia',
          coefficient: -0.982,
          strength: 'FUERTE',
          clients: 1,
          sessions: 4,
        },
      ],
    }
  }

  async getExerciseAbandonment(): Promise<ExerciseAbandonmentReport> {
    return {
      generatedAt: '2026-12-13T10:00:00.000Z',
      period: { months: 1, cutoffDate: '2026-11-15T00:00:00.000Z' },
      summary: {
        exercisesAnalyzed: 2,
        assignments: 5,
        abandonedAssignments: 3,
        abandonmentRate: 40,
      },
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
          locationId: 1,
          locationName: 'Sede Centro',
          programId: 1,
          programName: 'Hipertrofia',
          adjustmentRequests: 1,
          clientSessions: 2,
          clientAverage: 50,
          locationSessions: 4,
          locationAverage: 70,
          difference: -20,
          status: 'POR_DEBAJO',
        },
      ],
      byLocationProgram: [
        {
          locationId: 1,
          locationName: 'Sede Centro',
          programId: 1,
          programName: 'Hipertrofia',
          adjustedClients: 1,
          adjustedAverage: 50,
          locationAverage: 70,
          difference: -20,
        },
      ],
      summary: { total: 1, above: 0, equal: 0, below: 1, noData: 0 },
    }
  }
}