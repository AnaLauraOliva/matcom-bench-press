import { describe, expect, it, vi } from 'vitest'

import type { ValidatedRoutinesReportRepository } from '../../ports/ValidatedRoutinesReportRepository'
import { DownloadValidatedRoutinesReportPdf } from './DownloadValidatedRoutinesReportPdf'
import { GetValidatedRoutinesReport } from './GetValidatedRoutinesReport'

describe('casos de uso del reporte de validaciones', () => {
  it('delega la consulta en el repositorio y devuelve la página', async () => {
    const page = {
      validator: { id: 6, name: 'Satoru Gojo' },
      validations: [],
      total: 0,
      page: 1,
      limit: 20,
      totalPages: 0,
      summary: { total: 0, approved: 0, rejected: 0, byMonth: [] },
    }
    const repository: ValidatedRoutinesReportRepository = {
      getReport: vi.fn().mockResolvedValue(page),
      exportPdf: vi.fn(),
    }

    await expect(
      new GetValidatedRoutinesReport(repository).execute({
        validatorId: 6,
        page: 1,
      }),
    ).resolves.toBe(page)
    expect(repository.getReport).toHaveBeenCalledWith({
      validatorId: 6,
      page: 1,
    })
  })

  it('exporta el PDF con página 1 y límite 100 conservando el revisor y el orden', async () => {
    const pdf = { content: new Blob(['pdf']), fileName: 'reporte.pdf' }
    const repository: ValidatedRoutinesReportRepository = {
      getReport: vi.fn(),
      exportPdf: vi.fn().mockResolvedValue(pdf),
    }

    await expect(
      new DownloadValidatedRoutinesReportPdf(repository).execute({
        validatorId: 2,
        sortBy: 'observations',
        sortOrder: 'asc',
      }),
    ).resolves.toBe(pdf)
    expect(repository.exportPdf).toHaveBeenCalledWith({
      validatorId: 2,
      sortBy: 'observations',
      sortOrder: 'asc',
      page: 1,
      limit: 100,
    })
  })
})
