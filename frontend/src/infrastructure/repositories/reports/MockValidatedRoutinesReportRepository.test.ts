import { describe, expect, it } from 'vitest'

import { MockValidatedRoutinesReportRepository } from './MockValidatedRoutinesReportRepository'

describe('MockValidatedRoutinesReportRepository', () => {
  it('devuelve las validaciones del revisor con fecha descendente por defecto', async () => {
    const report = await new MockValidatedRoutinesReportRepository().getReport({
      validatorId: 6,
    })

    expect(report.validator.id).toBe(6)
    expect(report.validations.map((validation) => validation.validationId)).toEqual([
      12, 7, 9, 5,
    ])
    expect(report.validations.map((validation) => validation.state)).toContain(
      'Aprobada',
    )
    expect(report.validations.map((validation) => validation.state)).toContain(
      'Rechazada',
    )
    expect(report.total).toBe(4)
    expect(report.page).toBe(1)
    expect(report.limit).toBe(20)
    expect(report.totalPages).toBe(1)
    expect(report.summary).toEqual({
      total: 4,
      approved: 2,
      rejected: 2,
      byMonth: [
        { month: '2026-11', approved: 0, rejected: 2 },
        { month: '2026-12', approved: 2, rejected: 0 },
      ],
    })
  })

  it('ordena por la columna elegida', async () => {
    const report = await new MockValidatedRoutinesReportRepository().getReport({
      validatorId: 6,
      sortBy: 'routineName',
      sortOrder: 'asc',
    })

    expect(report.validations.map((validation) => validation.routineName)).toEqual([
      'Circuito metabólico',
      'Empuje y tracción',
      'Fuerza tren inferior',
      'Movilidad general',
    ])
  })

  it('ordena por los programas de cada validación', async () => {
    const repository = new MockValidatedRoutinesReportRepository()

    const asc = await repository.getReport({
      validatorId: 6,
      sortBy: 'programs',
      sortOrder: 'asc',
    })
    expect(asc.validations.map((validation) => validation.validationId)).toEqual([
      7, 9, 12, 5,
    ])

    const desc = await repository.getReport({
      validatorId: 6,
      sortBy: 'programs',
      sortOrder: 'desc',
    })
    expect(desc.validations.map((validation) => validation.validationId)).toEqual([
      5, 12, 7, 9,
    ])
  })

  it('pagina los resultados según page y limit', async () => {
    const report = await new MockValidatedRoutinesReportRepository().getReport({
      validatorId: 6,
      page: 2,
      limit: 2,
    })

    expect(report.validations.map((validation) => validation.validationId)).toEqual([
      9, 5,
    ])
    expect(report.total).toBe(4)
    expect(report.totalPages).toBe(2)
  })

  it('devuelve copias para no alterar los datos de demostración', async () => {
    const repository = new MockValidatedRoutinesReportRepository()
    const first = await repository.getReport({ validatorId: 6 })
    first.validations[0].routineName = 'Cambiada'
    first.validations[0].programs[0].name = 'Cambiado'

    const second = await repository.getReport({ validatorId: 6 })

    expect(second.validations[0].routineName).toBe('Movilidad general')
    expect(second.validations[0].programs[0].name).toBe('Movilidad y Bienestar')
  })

  it('avisa que la exportación PDF no está disponible en modo demostración', async () => {
    await expect(
      new MockValidatedRoutinesReportRepository().exportPdf({ validatorId: 6 }),
    ).rejects.toThrow(
      'La exportación a PDF no está disponible en modo demostración.',
    )
  })
})
