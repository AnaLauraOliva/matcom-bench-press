import { describe, expect, it, vi } from 'vitest'

import type { GeneratedRoutinesReportRepository } from '../../ports/GeneratedRoutinesReportRepository'
import { DownloadGeneratedRoutinesReportPdf } from './DownloadGeneratedRoutinesReportPdf'
import { GetGeneratedRoutinesReport } from './GetGeneratedRoutinesReport'

describe('casos de uso del reporte de rutinas generadas', () => {
  it('delega la consulta en el repositorio y devuelve la página', async () => {
    const page = {
      program: { id: 1, name: 'Hipertrofia inicial' },
      routines: [],
      total: 0,
      page: 1,
      limit: 20,
      totalPages: 0,
      summary: { total: 0, creatorsSummary: {}, byMonth: [] },
    }
    const repository: GeneratedRoutinesReportRepository = {
      getReport: vi.fn().mockResolvedValue(page),
      exportPdf: vi.fn(),
    }

    await expect(
      new GetGeneratedRoutinesReport(repository).execute({ programId: 1, page: 1 }),
    ).resolves.toBe(page)
    expect(repository.getReport).toHaveBeenCalledWith({ programId: 1, page: 1 })
  })

  it('exporta el PDF con página 1 y límite 100 conservando programa y orden', async () => {
    const pdf = { content: new Blob(['pdf']), fileName: 'reporte.pdf' }
    const repository: GeneratedRoutinesReportRepository = {
      getReport: vi.fn(),
      exportPdf: vi.fn().mockResolvedValue(pdf),
    }

    await expect(
      new DownloadGeneratedRoutinesReportPdf(repository).execute({
        programId: 2,
        sortBy: 'creatorName',
        sortOrder: 'asc',
      }),
    ).resolves.toBe(pdf)
    expect(repository.exportPdf).toHaveBeenCalledWith({
      programId: 2,
      sortBy: 'creatorName',
      sortOrder: 'asc',
      page: 1,
      limit: 100,
    })
  })
})
