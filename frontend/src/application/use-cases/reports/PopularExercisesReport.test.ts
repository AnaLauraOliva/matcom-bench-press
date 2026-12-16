import { describe, expect, it, vi } from 'vitest'

import type { PopularExercisesReportRepository } from '../../ports/PopularExercisesReportRepository'
import { DownloadPopularExercisesReportPdf } from './DownloadPopularExercisesReportPdf'
import { GetPopularExercisesReport } from './GetPopularExercisesReport'

describe('casos de uso del reporte de ejercicios populares', () => {
  it('delega la consulta en el repositorio y devuelve el reporte', async () => {
    const report = {
      program: { id: 1, name: 'Hipertrofia inicial' },
      totalFinalRoutines: 0,
      exercises: [],
      summary: {
        totalFinalRoutines: 0,
        distinctExercises: 0,
        totalUses: 0,
        usageByIntensity: [],
        usageByMuscleGroup: [],
      },
    }
    const repository: PopularExercisesReportRepository = {
      getReport: vi.fn().mockResolvedValue(report),
      exportPdf: vi.fn(),
    }
    const query = {
      programId: 1,
      limit: 10,
      sortBy: 'name' as const,
      sortOrder: 'asc' as const,
    }

    await expect(
      new GetPopularExercisesReport(repository).execute(query),
    ).resolves.toBe(report)
    expect(repository.getReport).toHaveBeenCalledWith(query)
  })

  it('exporta el PDF con la consulta recibida', async () => {
    const pdf = { content: new Blob(['pdf']), fileName: 'reporte.pdf' }
    const repository: PopularExercisesReportRepository = {
      getReport: vi.fn(),
      exportPdf: vi.fn().mockResolvedValue(pdf),
    }
    const query = {
      programId: 2,
      limit: 10,
      sortBy: 'routinesCount' as const,
      sortOrder: 'desc' as const,
    }

    await expect(
      new DownloadPopularExercisesReportPdf(repository).execute(query),
    ).resolves.toBe(pdf)
    expect(repository.exportPdf).toHaveBeenCalledWith(query)
  })
})
