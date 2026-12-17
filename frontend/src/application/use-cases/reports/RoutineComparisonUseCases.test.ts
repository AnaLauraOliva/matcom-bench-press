import { describe, expect, it, vi } from 'vitest'

import type { RoutineComparisonRepository } from '../../ports/RoutineComparisonRepository'
import { DownloadRoutineComparisonPdf } from './DownloadRoutineComparisonPdf'
import { GetProgramRoutines } from './GetProgramRoutines'
import { GetRoutineComparison } from './GetRoutineComparison'

function createRepository(): RoutineComparisonRepository {
  return {
    compare: vi.fn(),
    exportPdf: vi.fn(),
    getProgramRoutines: vi.fn(),
  }
}

describe('casos de uso de la comparación de rutinas', () => {
  it('delega la comparación en el repositorio con los ids indicados', async () => {
    const comparison = { routines: [], comparison: { muscleGroups: [], intensities: [], criteria: [], balanceRanking: [] } }
    const repository = createRepository()
    vi.mocked(repository.compare).mockResolvedValue(comparison)

    await expect(new GetRoutineComparison(repository).execute([3, 5])).resolves.toBe(
      comparison,
    )
    expect(repository.compare).toHaveBeenCalledWith([3, 5])
  })

  it('exporta el PDF de las rutinas comparadas', async () => {
    const pdf = { content: new Blob(['pdf']), fileName: 'reporte.pdf' }
    const repository = createRepository()
    vi.mocked(repository.exportPdf).mockResolvedValue(pdf)

    await expect(new DownloadRoutineComparisonPdf(repository).execute([3, 5])).resolves.toBe(
      pdf,
    )
    expect(repository.exportPdf).toHaveBeenCalledWith([3, 5])
  })

  it('obtiene las rutinas activas de un programa', async () => {
    const routines = [{ id: 3, name: 'Fuerza tren superior' }]
    const repository = createRepository()
    vi.mocked(repository.getProgramRoutines).mockResolvedValue(routines)

    await expect(new GetProgramRoutines(repository).execute(1)).resolves.toBe(
      routines,
    )
    expect(repository.getProgramRoutines).toHaveBeenCalledWith(1)
  })
})
