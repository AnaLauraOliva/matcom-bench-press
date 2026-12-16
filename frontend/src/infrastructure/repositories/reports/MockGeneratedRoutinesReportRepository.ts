import type { GeneratedRoutinesReportRepository } from '../../../application/ports/GeneratedRoutinesReportRepository'
import type {
  GeneratedRoutineReportItem,
  GeneratedRoutinesReportPage,
  GeneratedRoutinesReportPdf,
  GeneratedRoutinesReportQuery,
  GeneratedRoutinesReportSortField,
  GeneratedRoutinesReportSummary,
} from '../../../domain/entities/GeneratedRoutinesReport'

const PROGRAM_NAMES: Record<number, string> = {
  1: 'Hipertrofia inicial',
  2: 'Resistencia general',
  3: 'Movilidad y Bienestar',
  4: 'Preparación deportiva',
}

const ROUTINES_BY_PROGRAM: Record<number, GeneratedRoutineReportItem[]> = {
  1: [
    {
      routineId: 1,
      routineName: 'Fuerza · Tren superior',
      creatorId: 3,
      creatorName: 'Carlos Pérez',
      date: '2026-12-09T00:00:00.000Z',
      parameters: { strength: 0.8, cardio: 0.1, flexibility: 0.1, exercisesNumber: 6 },
    },
    {
      routineId: 7,
      routineName: 'Empuje y tracción',
      creatorId: 4,
      creatorName: 'Ana Rodríguez',
      date: '2026-12-06T00:00:00.000Z',
      parameters: { strength: 0.7, cardio: 0.2, flexibility: 0.1, exercisesNumber: 5 },
    },
    {
      routineId: 10,
      routineName: 'Hipertrofia · Tren inferior',
      creatorId: 3,
      creatorName: 'Carlos Pérez',
      date: '2026-11-28T00:00:00.000Z',
      parameters: { strength: 0.75, cardio: 0.1, flexibility: 0.15, exercisesNumber: 6 },
    },
  ],
  2: [
    {
      routineId: 8,
      routineName: 'Circuito metabólico',
      creatorId: 4,
      creatorName: 'Ana Rodríguez',
      date: '2026-12-05T00:00:00.000Z',
      parameters: { strength: 0.2, cardio: 0.65, flexibility: 0.15, exercisesNumber: 6 },
    },
    {
      routineId: 11,
      routineName: 'Resistencia aeróbica',
      creatorId: 3,
      creatorName: 'Carlos Pérez',
      date: '2026-11-20T00:00:00.000Z',
      parameters: { strength: 0.25, cardio: 0.6, flexibility: 0.15, exercisesNumber: 5 },
    },
  ],
  3: [
    {
      routineId: 9,
      routineName: 'Movilidad de cadera',
      creatorId: 2,
      creatorName: 'María González',
      date: '2026-12-04T00:00:00.000Z',
      parameters: { strength: 0.1, cardio: 0.15, flexibility: 0.75, exercisesNumber: 5 },
    },
  ],
}

type SortComparator = (
  a: GeneratedRoutineReportItem,
  b: GeneratedRoutineReportItem,
) => number

const SORT_STRATEGIES: Record<GeneratedRoutinesReportSortField, SortComparator> = {
  routineName: (a, b) => a.routineName.localeCompare(b.routineName),
  creatorName: (a, b) => a.creatorName.localeCompare(b.creatorName),
  date: (a, b) => a.date.localeCompare(b.date),
  strength: (a, b) => a.parameters.strength - b.parameters.strength,
  flexibility: (a, b) => a.parameters.flexibility - b.parameters.flexibility,
  cardio: (a, b) => a.parameters.cardio - b.parameters.cardio,
  exercisesNumber: (a, b) =>
    a.parameters.exercisesNumber - b.parameters.exercisesNumber,
}

function buildSummary(
  routines: readonly GeneratedRoutineReportItem[],
): GeneratedRoutinesReportSummary {
  const creatorsSummary: Record<number, number> = {}
  const months = new Map<string, Record<number, number>>()

  for (const routine of routines) {
    const month = routine.date.slice(0, 7)
    creatorsSummary[routine.creatorId] =
      (creatorsSummary[routine.creatorId] ?? 0) + 1
    const monthCreators = months.get(month) ?? {}
    monthCreators[routine.creatorId] =
      (monthCreators[routine.creatorId] ?? 0) + 1
    months.set(month, monthCreators)
  }

  return {
    total: routines.length,
    creatorsSummary,
    byMonth: [...months.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, monthCreators]) => ({
        month,
        creatorsSummary: monthCreators,
      })),
  }
}

/** Datos de demostración del reporte de rutinas generadas, sin backend. */
export class MockGeneratedRoutinesReportRepository
  implements GeneratedRoutinesReportRepository
{
  async getReport(
    query: GeneratedRoutinesReportQuery,
  ): Promise<GeneratedRoutinesReportPage> {
    const programName =
      PROGRAM_NAMES[query.programId] ?? 'Programa de demostración'
    const sourceRoutines = ROUTINES_BY_PROGRAM[query.programId] ?? []
    const sortBy = query.sortBy ?? 'date'
    const sortOrder = query.sortOrder ?? 'desc'
    const factor = sortOrder === 'asc' ? 1 : -1
    const sorted = [...sourceRoutines].sort(
      (a, b) => SORT_STRATEGIES[sortBy](a, b) * factor,
    )
    const page = query.page ?? 1
    const limit = query.limit ?? 20
    const total = sorted.length
    const start = (page - 1) * limit
    const routines = sorted
      .slice(start, start + limit)
      .map((routine) => ({
        ...routine,
        parameters: { ...routine.parameters },
      }))

    return {
      program: { id: query.programId, name: programName },
      routines,
      total,
      page,
      limit,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      summary: buildSummary(sourceRoutines),
    }
  }

  async exportPdf(
    _query: GeneratedRoutinesReportQuery,
  ): Promise<GeneratedRoutinesReportPdf> {
    void _query
    throw new Error('La exportación a PDF no está disponible en modo demostración.')
  }
}
