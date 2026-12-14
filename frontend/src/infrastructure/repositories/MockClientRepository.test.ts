import { describe, expect, it } from 'vitest'

import { MockClientRepository } from './MockClientRepository'

describe('MockClientRepository.getProgressReport', () => {
  it('devuelve las sesiones del cliente consultado, no siempre las del cliente demo', async () => {
    const repository = new MockClientRepository()

    const ownReport = await repository.getProgressReport(9)
    const otherReport = await repository.getProgressReport(16)

    expect(ownReport.totalSessions).toBe(3)
    expect(otherReport.totalSessions).toBeGreaterThan(0)
    expect(otherReport.history.map((row) => row.routineName)).toEqual([
      'Circuito metabólico',
    ])
  })

  it('filtra por programa y rutina sobre las sesiones del cliente', async () => {
    const repository = new MockClientRepository()

    const byProgram = await repository.getProgressReport(15, 1)
    const byRoutine = await repository.getProgressReport(15, 1, 7)

    expect(
      byProgram.history.every((row) => row.programName === 'Hipertrofia inicial'),
    ).toBe(true)
    expect(byRoutine.history).toHaveLength(1)
    expect(byRoutine.history[0].routineName).toBe('Empuje y tracción')
  })

  it('devuelve un reporte vacío para un cliente sin sesiones', async () => {
    const repository = new MockClientRepository()

    const report = await repository.getProgressReport(999)

    expect(report.totalSessions).toBe(0)
    expect(report.history).toEqual([])
  })
})
