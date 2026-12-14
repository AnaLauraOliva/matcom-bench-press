import { describe, expect, it, vi } from 'vitest'

import { MockClientRepository } from '../../../infrastructure/repositories/MockClientRepository'
import { CancelAdjustmentRequest } from './CancelAdjustmentRequest'
import { DeactivateAccount } from './DeactivateAccount'
import { GetAdjustmentRequests } from './GetAdjustmentRequests'
import { GetClientProfile } from './GetClientProfile'
import { GetClientProgressReport } from './GetClientProgressReport'
import { GetClientRoutines } from './GetClientRoutines'
import { GetClientSessions } from './GetClientSessions'
import { GetEligibleTrainers } from './GetEligibleTrainers'
import { GetGymPrograms } from './GetGymPrograms'
import { LogWorkoutSession } from './LogWorkoutSession'
import { RequestRoutineAdjustment } from './RequestRoutineAdjustment'
import { UpdateClientProfile } from './UpdateClientProfile'

describe('Casos de uso del módulo Cliente', () => {
  it('consulta perfil, programas del gimnasio, rutinas, entrenadores, solicitudes, sesiones y reporte', async () => {
    const repository = new MockClientRepository()

    const profile = await new GetClientProfile(repository).execute(9)
    const gymPrograms = await new GetGymPrograms(repository).execute()
    const routines = await new GetClientRoutines(repository).execute()
    const trainers = await new GetEligibleTrainers(repository).execute(1)
    const requests = await new GetAdjustmentRequests(repository).execute()
    const sessions = await new GetClientSessions(repository).execute(9)
    const report = await new GetClientProgressReport(repository).execute(9)

    expect(profile.idUser).toBe(9)
    expect(profile.enrolledPrograms.length).toBeGreaterThan(0)
    expect(gymPrograms.length).toBeGreaterThan(profile.enrolledPrograms.length)
    expect(routines.length).toBeGreaterThan(0)
    expect(trainers.length).toBeGreaterThan(0)
    expect(requests.length).toBeGreaterThan(0)
    expect(sessions.length).toBeGreaterThan(0)
    expect(report.totalSessions).toBe(sessions.length)
  })

  it('valida el identificador de rutina al consultar entrenadores elegibles', async () => {
    const useCase = new GetEligibleTrainers(new MockClientRepository())

    await expect(useCase.execute(0)).rejects.toThrow('Identificador de rutina no válido')
    await expect(useCase.execute(-3)).rejects.toThrow('Identificador de rutina no válido')
  })

  it('valida y normaliza la actualización completa de perfil y contraseña opcional', async () => {
    const repository = new MockClientRepository()
    const useCase = new UpdateClientProfile(repository)

    await expect(
      useCase.execute(9, {
        name: '  ',
        email: 'light@gym.test',
        phone: '55501019',
        age: 23,
        gender: 'MASCULINO',
        idLocation: 1,
      }),
    ).rejects.toThrow('El nombre es obligatorio')

    await expect(
      useCase.execute(9, {
        name: 'Light',
        email: 'correo-invalido',
        phone: '55501019',
        age: 23,
        gender: 'MASCULINO',
        idLocation: 1,
      }),
    ).rejects.toThrow('correo electrónico no es válido')

    await expect(
      useCase.execute(9, {
        name: 'Light',
        email: 'light@gym.test',
        phone: '  ',
        age: 23,
        gender: 'MASCULINO',
        idLocation: 1,
      }),
    ).rejects.toThrow('El teléfono es obligatorio')

    await expect(
      useCase.execute(9, {
        name: 'Light',
        email: 'light@gym.test',
        phone: '55501019',
        age: 0,
        gender: 'MASCULINO',
        idLocation: 1,
      }),
    ).rejects.toThrow('La edad debe ser un entero entre 1 y 120 años')

    await expect(
      useCase.execute(9, {
        name: 'Light',
        email: 'light@gym.test',
        phone: '55501019',
        age: 23,
        gender: 'MASCULINO',
        idLocation: 1,
        password: '123',
      }),
    ).rejects.toThrow('entre 8 y 72 caracteres')

    const updated = await useCase.execute(9, {
      name: '  Light Yagami Actualizado ',
      email: '  LIGHT.NUEVO@GYM.TEST ',
      phone: ' 55509999 ',
      age: 25,
      gender: 'OTRO',
      idLocation: 2,
      password: 'NuevaPassword2026!',
    })

    expect(updated.name).toBe('Light Yagami Actualizado')
    expect(updated.email).toBe('light.nuevo@gym.test')
    expect(updated.phone).toBe('55509999')
    expect(updated.age).toBe(25)
    expect(updated.gender).toBe('OTRO')
    expect(updated.location.name).toBe('Sede Este')
  })

  it('valida y registra una solicitud de ajuste y permite cancelarla', async () => {
    const repository = new MockClientRepository()
    const requestUseCase = new RequestRoutineAdjustment(repository)
    const cancelUseCase = new CancelAdjustmentRequest(repository)

    await expect(
      requestUseCase.execute({ routineId: 0, trainerId: 7 }),
    ).rejects.toThrow('La rutina seleccionada no es válida')

    await expect(
      requestUseCase.execute({ routineId: 1, trainerId: 0 }),
    ).rejects.toThrow('Debes seleccionar un entrenador')

    await expect(
      requestUseCase.execute({
        routineId: 1,
        trainerId: 7,
        reason: 'a'.repeat(501),
      }),
    ).rejects.toThrow('500 caracteres')

    await expect(
      requestUseCase.execute({ routineId: 2, trainerId: 7 }),
    ).rejects.toThrow('estado Activo')

    const created = await requestUseCase.execute({
      routineId: 1,
      trainerId: 7,
      reason: '   ',
    })
    expect(created.state).toBe('Pendiente')
    expect(created.reason).toBeNull()

    await expect(cancelUseCase.execute(0)).rejects.toThrow('Identificador de solicitud')
    const cancelled = await cancelUseCase.execute(created.id)
    expect(cancelled.state).toBe('Cancelada')
  })

  it('valida y registra una sesión ejecutada recalculando el reporte', async () => {
    const repository = new MockClientRepository()
    const logSession = new LogWorkoutSession(repository)
    const getReport = new GetClientProgressReport(repository)

    await expect(
      logSession.execute(9, {
        routineId: 1,
        durationMinutes: 0,
        exerciseResults: [
          { exerciseId: 1, exerciseName: 'Press de banca', intensity: 'Alto', completed: true },
        ],
      }),
    ).rejects.toThrow('mayor a 0 minutos')

    await expect(
      logSession.execute(9, {
        routineId: 1,
        durationMinutes: 40,
        exerciseResults: [],
      }),
    ).rejects.toThrow('al menos un ejercicio')

    await expect(
      logSession.execute(9, {
        routineId: 2,
        durationMinutes: 30,
        exerciseResults: [
          { exerciseId: 5, exerciseName: 'Caminata rápida', intensity: 'Bajo', completed: true },
        ],
      }),
    ).rejects.toThrow('estado Activo')

    const before = await getReport.execute(9)
    const created = await logSession.execute(9, {
      routineId: 1,
      durationMinutes: 45,
      overallNotes: '  Buena sesión  ',
      exerciseResults: [
        { exerciseId: 1, exerciseName: 'Press de banca', intensity: 'Alto', completed: true },
        { exerciseId: 2, exerciseName: 'Sentadilla', intensity: 'Alto', completed: false },
      ],
    })

    expect(created.completionRate).toBe(50)
    expect(created.overallNotes).toBe('Buena sesión')

    const after = await getReport.execute(9)
    expect(after.totalSessions).toBe(before.totalSessions + 1)
    expect(after.totalMinutes).toBe(before.totalMinutes + 45)
  })

  it('delega la desactivación lógica de la cuenta', async () => {
    const repository = new MockClientRepository()
    const spy = vi.spyOn(repository, 'deactivateAccount')

    await new DeactivateAccount(repository).execute(9)

    expect(spy).toHaveBeenCalledWith(9)
    const profile = await repository.getProfileById(9)
    expect(profile.active).toBe(false)
  })
})