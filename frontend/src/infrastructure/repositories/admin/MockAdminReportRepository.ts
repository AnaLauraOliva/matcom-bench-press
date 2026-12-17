import type {
  AdminReportRepository,
  ReportFilters,
} from '../../../application/ports/AdminReportRepository'
import type {
  AdjustmentPerformanceReport,
  AdminProgressReport,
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
const CLIENTS: ReportValidator[] = [
  { id: 9, name: 'Light Yagami' },
  { id: 15, name: 'Sofía Herrera' },
]

/** Datos de ejemplo para explorar el panel sin backend. */
export class MockAdminReportRepository implements AdminReportRepository {
  async getValidators(): Promise<ReportValidator[]> {
    return VALIDATORS
  }

  async getClients(): Promise<ReportValidator[]> {
    return CLIENTS
  }

  async getProgressReport(
    filters?: ReportFilters & {
      clientId?: number
      programId?: number
      routineId?: number
    },
  ): Promise<AdminProgressReport> {
    const selectedClient =
      filters?.clientId !== undefined
        ? (CLIENTS.find((item) => item.id === filters.clientId) ?? null)
        : null

    const byClientAll = [
      {
        clientId: 9,
        clientName: 'Light Yagami',
        sessions: 3,
        totalMinutes: 200,
        averageDurationMinutes: 66.7,
        averageCompletionRate: 93.3,
        completedExercises: 12,
        executedExercises: 13,
        totalRoutineExercises: 13,
        firstSessionDate: '2026-10-15T00:00:00.000Z',
        lastSessionDate: '2026-10-19T00:00:00.000Z',
      },
      {
        clientId: 15,
        clientName: 'Sofía Herrera',
        sessions: 2,
        totalMinutes: 115,
        averageDurationMinutes: 57.5,
        averageCompletionRate: 83.5,
        completedExercises: 5,
        executedExercises: 6,
        totalRoutineExercises: 6,
        firstSessionDate: '2026-12-03T00:00:00.000Z',
        lastSessionDate: '2026-12-10T00:00:00.000Z',
      },
    ]

    const byClient = selectedClient
      ? byClientAll.filter((item) => item.clientId === selectedClient.id)
      : byClientAll

    return {
      client: selectedClient
        ? { id: selectedClient.id, name: selectedClient.name ?? '' }
        : null,
      summary: {
        sessions: byClient.reduce((sum, item) => sum + item.sessions, 0),
        totalMinutes: byClient.reduce((sum, item) => sum + item.totalMinutes, 0),
        averageDurationMinutes: selectedClient ? 66.7 : 63,
        averageCompletionRate: selectedClient ? 93.3 : 89.4,
        completedExercises: byClient.reduce(
          (sum, item) => sum + item.completedExercises,
          0,
        ),
        executedExercises: byClient.reduce(
          (sum, item) => sum + item.executedExercises,
          0,
        ),
        totalRoutineExercises: byClient.reduce(
          (sum, item) => sum + item.totalRoutineExercises,
          0,
        ),
        firstSessionDate: '2026-10-15T00:00:00.000Z',
        lastSessionDate: '2026-12-10T00:00:00.000Z',
      },
      byProgram: [
        {
          programId: 1,
          programName: 'Hipertrofia inicial',
          sessions: 4,
          totalMinutes: 265,
          averageDurationMinutes: 66.3,
          averageCompletionRate: 86.8,
          completedExercises: 14,
          executedExercises: 16,
          totalRoutineExercises: 16,
          firstSessionDate: '2026-10-17T00:00:00.000Z',
          lastSessionDate: '2026-12-10T00:00:00.000Z',
        },
        {
          programId: 2,
          programName: 'Resistencia general',
          sessions: 1,
          totalMinutes: 50,
          averageDurationMinutes: 50,
          averageCompletionRate: 100,
          completedExercises: 3,
          executedExercises: 3,
          totalRoutineExercises: 3,
          firstSessionDate: '2026-10-15T00:00:00.000Z',
          lastSessionDate: '2026-10-15T00:00:00.000Z',
        },
      ],
      byMonth: [
        {
          month: '2026-10',
          sessions: 3,
          totalMinutes: 200,
          averageDurationMinutes: 66.7,
          averageCompletionRate: 93.3,
          completedExercises: 12,
          executedExercises: 13,
          totalRoutineExercises: 13,
          firstSessionDate: '2026-10-15T00:00:00.000Z',
          lastSessionDate: '2026-10-19T00:00:00.000Z',
        },
        {
          month: '2026-12',
          sessions: 2,
          totalMinutes: 115,
          averageDurationMinutes: 57.5,
          averageCompletionRate: 83.5,
          completedExercises: 5,
          executedExercises: 6,
          totalRoutineExercises: 6,
          firstSessionDate: '2026-12-03T00:00:00.000Z',
          lastSessionDate: '2026-12-10T00:00:00.000Z',
        },
      ],
      byRoutine: [
        {
          routineId: 1,
          routineName: 'Fuerza cuerpo completo',
          sessions: 2,
          totalMinutes: 150,
          averageDurationMinutes: 75,
          averageCompletionRate: 90,
          completedExercises: 9,
          executedExercises: 10,
          totalRoutineExercises: 10,
          firstSessionDate: '2026-10-17T00:00:00.000Z',
          lastSessionDate: '2026-10-19T00:00:00.000Z',
        },
      ],
      byClient,
      recentSessions: [
        {
          id: 4,
          clientId: 15,
          clientName: 'Sofía Herrera',
          routineId: 7,
          routineName: 'Empuje y tracción',
          date: '2026-12-10T00:00:00.000Z',
          durationMinutes: 55,
          completionRate: 100,
          executedExercises: 3,
          completedExercises: 3,
          totalRoutineExercises: 3,
        },
        {
          id: 1,
          clientId: 9,
          clientName: 'Light Yagami',
          routineId: 1,
          routineName: 'Fuerza cuerpo completo',
          date: '2026-10-19T00:00:00.000Z',
          durationMinutes: 80,
          completionRate: 100,
          executedExercises: 5,
          completedExercises: 5,
          totalRoutineExercises: 5,
        },
      ].filter((item) =>
        selectedClient ? item.clientId === selectedClient.id : true,
      ),
    }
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

  async getIntensityPerformance(
    filters?: ReportFilters & { programId?: number },
  ): Promise<IntensityPerformanceReport> {
    if (filters?.programId !== undefined && filters.programId !== PROGRAM.id) {
      return { programs: [], comparison: [] }
    }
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

  async getExerciseAbandonment(
    filters?: ReportFilters & { programId?: number },
  ): Promise<ExerciseAbandonmentReport> {
    if (filters?.programId !== undefined && filters.programId !== PROGRAM.id) {
      return {
        generatedAt: '2026-12-13T10:00:00.000Z',
        period: { months: 1, cutoffDate: '2026-11-15T00:00:00.000Z' },
        summary: {
          exercisesAnalyzed: 0,
          assignments: 0,
          abandonedAssignments: 0,
          abandonmentRate: 0,
        },
        exercises: [],
      }
    }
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

  async getAdjustmentPerformance(
    filters?: ReportFilters & { programId?: number },
  ): Promise<AdjustmentPerformanceReport> {
    if (filters?.programId !== undefined && filters.programId !== PROGRAM.id) {
      return {
        rows: [],
        byLocationProgram: [],
        summary: { total: 0, above: 0, equal: 0, below: 0, noData: 0 },
      }
    }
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