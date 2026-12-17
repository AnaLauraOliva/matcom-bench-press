import type { ValidatedRoutinesReportRepository } from '../../../application/ports/ValidatedRoutinesReportRepository'
import type {
  ValidatedRoutineReportItem,
  ValidatedRoutinesReportPage,
  ValidatedRoutinesReportPdf,
  ValidatedRoutinesReportQuery,
  ValidatedRoutinesReportSortField,
  ValidatedRoutinesReportSummary,
} from '../../../domain/entities/ValidatedRoutinesReport'

const DEMO_VALIDATIONS: ValidatedRoutineReportItem[] = [
  {
    validationId: 12,
    routineId: 3,
    routineName: 'Movilidad general',
    programs: [{ id: 3, name: 'Movilidad y Bienestar' }],
    state: 'Aprobada',
    validationDate: '2026-12-10T00:00:00.000Z',
    observations: 'Cumple con los requisitos del programa',
  },
  {
    validationId: 7,
    routineId: 7,
    routineName: 'Empuje y tracción',
    programs: [{ id: 1, name: 'Hipertrofia inicial' }],
    state: 'Aprobada',
    validationDate: '2026-12-06T00:00:00.000Z',
    observations: '',
  },
  {
    validationId: 9,
    routineId: 2,
    routineName: 'Fuerza tren inferior',
    programs: [{ id: 1, name: 'Hipertrofia inicial' }],
    state: 'Rechazada',
    validationDate: '2026-11-28T00:00:00.000Z',
    observations: 'Falta trabajo de flexibilidad',
  },
  {
    validationId: 5,
    routineId: 8,
    routineName: 'Circuito metabólico',
    programs: [{ id: 2, name: 'Resistencia general' }],
    state: 'Rechazada',
    validationDate: '2026-11-15T00:00:00.000Z',
    observations: 'Volumen excesivo para el nivel',
  },
]

type SortComparator = (
  a: ValidatedRoutineReportItem,
  b: ValidatedRoutineReportItem,
) => number

const SORT_STRATEGIES: Record<ValidatedRoutinesReportSortField, SortComparator> = {
  routineName: (a, b) => a.routineName.localeCompare(b.routineName),
  programs: (a, b) =>
    a.programs
      .map((program) => program.name)
      .join(', ')
      .localeCompare(
        b.programs.map((program) => program.name).join(', '),
        'es',
        { sensitivity: 'base' },
      ),
  state: (a, b) => a.state.localeCompare(b.state),
  date: (a, b) => a.validationDate.localeCompare(b.validationDate),
  observations: (a, b) => a.observations.localeCompare(b.observations),
}

function buildSummary(
  validations: readonly ValidatedRoutineReportItem[],
): ValidatedRoutinesReportSummary {
  const months = new Map<string, { approved: number; rejected: number }>()
  let approved = 0
  let rejected = 0

  for (const validation of validations) {
    const month = validation.validationDate.slice(0, 7)
    const bucket = months.get(month) ?? { approved: 0, rejected: 0 }
    if (validation.state === 'Aprobada') {
      bucket.approved += 1
      approved += 1
    } else {
      bucket.rejected += 1
      rejected += 1
    }
    months.set(month, bucket)
  }

  return {
    total: approved + rejected,
    approved,
    rejected,
    byMonth: [...months.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, bucket]) => ({ month, ...bucket })),
  }
}

/** Datos de demostración del reporte de validaciones, sin backend. */
export class MockValidatedRoutinesReportRepository
  implements ValidatedRoutinesReportRepository
{
  async getReport(
    query: ValidatedRoutinesReportQuery,
  ): Promise<ValidatedRoutinesReportPage> {
    const sortBy = query.sortBy ?? 'date'
    const sortOrder = query.sortOrder ?? 'desc'
    const factor = sortOrder === 'asc' ? 1 : -1
    const sorted = [...DEMO_VALIDATIONS].sort(
      (a, b) => SORT_STRATEGIES[sortBy](a, b) * factor,
    )
    const page = query.page ?? 1
    const limit = query.limit ?? 20
    const total = sorted.length
    const start = (page - 1) * limit
    const validations = sorted
      .slice(start, start + limit)
      .map((validation) => ({
        ...validation,
        programs: validation.programs.map((program) => ({ ...program })),
      }))

    return {
      validator: { id: query.validatorId, name: 'Jefe de sala demo' },
      validations,
      total,
      page,
      limit,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      summary: buildSummary(DEMO_VALIDATIONS),
    }
  }

  async exportPdf(
    _query: ValidatedRoutinesReportQuery,
  ): Promise<ValidatedRoutinesReportPdf> {
    void _query
    throw new Error('La exportación a PDF no está disponible en modo demostración.')
  }
}
