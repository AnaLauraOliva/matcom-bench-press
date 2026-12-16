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

  it('filtra las sesiones del reporte por rango de fechas inclusive', async () => {
    const repository = new MockClientRepository()

    const december = await repository.getProgressReport(
      15,
      undefined,
      undefined,
      '2026-12-05',
      '2026-12-15',
    )
    const earlyDecember = await repository.getProgressReport(
      15,
      undefined,
      undefined,
      '2026-12-01',
      '2026-12-04',
    )
    const empty = await repository.getProgressReport(
      15,
      undefined,
      undefined,
      '2026-11-01',
      '2026-11-30',
    )

    expect(december.history).toEqual([
      expect.objectContaining({ executedAt: '2026-12-10' }),
    ])
    expect(earlyDecember.history).toEqual([
      expect.objectContaining({ executedAt: '2026-12-03' }),
    ])
    expect(empty.totalSessions).toBe(0)
  })

  it('devuelve un reporte vacío para un cliente sin sesiones', async () => {
    const repository = new MockClientRepository()

    const report = await repository.getProgressReport(999)

    expect(report.totalSessions).toBe(0)
    expect(report.history).toEqual([])
  })
})

describe('MockClientRepository de programas', () => {
  it('expone el catálogo y permite solicitar y cancelar inscripciones', async () => {
    const repository = new MockClientRepository()

    const programs = await repository.getGymPrograms()
    expect(programs.map((program) => program.programId)).toEqual([1, 2, 3])

    await repository.cancelEnrollmentRequest(201)
    const created = await repository.requestProgramEnrollment(9, 3)
    expect(created).toMatchObject({
      clientId: 9,
      programId: 3,
      type: 'ASIGNAR',
    })

    await expect(repository.requestProgramEnrollment(9, 3)).rejects.toThrow(
      'Ya existe una solicitud pendiente',
    )

    const requests = await repository.getEnrollmentRequests()
    const pending = requests.find(
      (request) => request.programId === 3 && request.type === 'ASIGNAR',
    )
    expect(pending).toBeDefined()

    await repository.cancelEnrollmentRequest(pending!.id)
    expect(
      (await repository.getEnrollmentRequests()).some(
        (request) => request.id === pending!.id,
      ),
    ).toBe(false)
  })

  it('solicita baja de un programa inscrito como DESASIGNAR', async () => {
    const repository = new MockClientRepository()

    const request = await repository.requestProgramStateChange(9, 1, 'Inactivo')

    expect(request).toMatchObject({
      programId: 1,
      type: 'DESASIGNAR',
    })
  })
})

describe('MockClientRepository de asignación de rutinas', () => {
  it('lista rutinas disponibles por programa y gestiona solicitudes', async () => {
    const repository = new MockClientRepository()

    expect(await repository.getAvailableRoutinesForProgram(3)).toEqual([
      {
        id: 4,
        name: 'Movilidad inicial',
        programId: 3,
        programName: 'Movilidad y Bienestar',
      },
    ])
    expect(await repository.getAvailableRoutinesForProgram(9)).toEqual([])

    const created = await repository.requestRoutineAssignment(9, 4)
    expect(created).toMatchObject({ clientId: 9, routineId: 4, type: 'ASIGNAR' })

    await expect(repository.requestRoutineAssignment(9, 4)).rejects.toThrow(
      'Ya existe una solicitud pendiente',
    )

    const requests = await repository.getRoutineAssignmentRequests()
    expect(requests).toHaveLength(1)

    await repository.cancelRoutineAssignmentRequest(created.id)
    expect(await repository.getRoutineAssignmentRequests()).toEqual([])
  })
})

describe('MockClientRepository de abandono de ejercicios', () => {
  it('devuelve un top RF-28 y lo filtra por programa', async () => {
    const repository = new MockClientRepository()

    const all = await repository.getExerciseAbandonmentReport()
    expect(all.exercises).toHaveLength(3)
    expect(all.exercises[0]).toMatchObject({
      name: 'Press de banca',
      abandonmentRate: 60,
    })
    expect(all.summary.abandonmentRate).toBeGreaterThan(0)

    const byProgram = await repository.getExerciseAbandonmentReport(2)
    expect(byProgram.exercises).toHaveLength(1)
    expect(byProgram.exercises[0].name).toBe('Caminata rápida')
  })
})
