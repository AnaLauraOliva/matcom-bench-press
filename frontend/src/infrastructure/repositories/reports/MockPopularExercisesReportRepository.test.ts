import { describe, expect, it } from 'vitest'

import { MockPopularExercisesReportRepository } from './MockPopularExercisesReportRepository'

describe('MockPopularExercisesReportRepository', () => {
  it('devuelve el ranking demo ordenado por usos descendente por defecto', async () => {
    const report = await new MockPopularExercisesReportRepository().getReport({
      programId: 1,
    })

    expect(report.program).toEqual({ id: 1, name: 'Hipertrofia inicial' })
    expect(report.exercises.map((exercise) => exercise.name)).toEqual([
      'Press de banca',
      'Remo con barra',
      'Sentadilla',
      'Estiramiento de hombros',
    ])
    expect(report.exercises.map((exercise) => exercise.rank)).toEqual([1, 2, 3, 4])
    expect(report.summary.totalUses).toBe(10)
    expect(report.summary.distinctExercises).toBe(4)
  })

  it('ordena por el campo elegido y respeta el límite', async () => {
    const report = await new MockPopularExercisesReportRepository().getReport({
      programId: 1,
      sortBy: 'name',
      sortOrder: 'asc',
      limit: 2,
    })

    expect(report.exercises.map((exercise) => exercise.name)).toEqual([
      'Estiramiento de hombros',
      'Press de banca',
    ])
  })

  it('avisa que la exportación PDF no está disponible en modo demostración', async () => {
    await expect(
      new MockPopularExercisesReportRepository().exportPdf({ programId: 1 }),
    ).rejects.toThrow('La exportación a PDF no está disponible en modo demostración.')
  })
})
