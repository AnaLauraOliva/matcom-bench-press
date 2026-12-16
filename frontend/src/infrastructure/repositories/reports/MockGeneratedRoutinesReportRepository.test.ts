import { describe, expect, it } from 'vitest'

import { MockGeneratedRoutinesReportRepository } from './MockGeneratedRoutinesReportRepository'

describe('MockGeneratedRoutinesReportRepository', () => {
  it('devuelve las rutinas del programa con fecha descendente por defecto', async () => {
    const report = await new MockGeneratedRoutinesReportRepository().getReport({
      programId: 1,
    })

    expect(report.program).toEqual({ id: 1, name: 'Hipertrofia inicial' })
    expect(report.routines.map((routine) => routine.routineId)).toEqual([1, 7, 10])
    expect(report.total).toBe(3)
    expect(report.page).toBe(1)
    expect(report.limit).toBe(20)
    expect(report.totalPages).toBe(1)
    expect(report.summary).toEqual({
      total: 3,
      creatorsSummary: { 3: 2, 4: 1 },
      byMonth: [
        { month: '2026-11', creatorsSummary: { 3: 1 } },
        { month: '2026-12', creatorsSummary: { 3: 1, 4: 1 } },
      ],
    })
  })

  it('ordena por la columna elegida en parámetros de generación', async () => {
    const report = await new MockGeneratedRoutinesReportRepository().getReport({
      programId: 1,
      sortBy: 'strength',
      sortOrder: 'asc',
    })

    expect(report.routines.map((routine) => routine.parameters.strength)).toEqual([
      0.7, 0.75, 0.8,
    ])
  })

  it('pagina los resultados según page y limit', async () => {
    const report = await new MockGeneratedRoutinesReportRepository().getReport({
      programId: 1,
      page: 2,
      limit: 2,
    })

    expect(report.routines.map((routine) => routine.routineId)).toEqual([10])
    expect(report.total).toBe(3)
    expect(report.totalPages).toBe(2)
  })

  it('devuelve una página vacía para un programa sin rutinas', async () => {
    const report = await new MockGeneratedRoutinesReportRepository().getReport({
      programId: 4,
    })

    expect(report.routines).toEqual([])
    expect(report.total).toBe(0)
    expect(report.totalPages).toBe(0)
    expect(report.summary).toEqual({
      total: 0,
      creatorsSummary: {},
      byMonth: [],
    })
  })

  it('avisa que la exportación PDF no está disponible en modo demostración', async () => {
    await expect(
      new MockGeneratedRoutinesReportRepository().exportPdf({ programId: 1 }),
    ).rejects.toThrow('La exportación a PDF no está disponible en modo demostración.')
  })
})
