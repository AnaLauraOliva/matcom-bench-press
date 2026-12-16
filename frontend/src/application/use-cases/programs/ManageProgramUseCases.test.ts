import { describe, expect, it, vi } from 'vitest'

import type { ProgramRepository } from '../../ports/ProgramRepository'
import {
  AdminEnrollClient,
  CreateProgram,
  GetAdminEnrollmentRequests,
  GetProgramMuscleGroups,
  RejectAdminEnrollmentRequest,
  SetTrainerProgramPermissions,
  UpdateProgram,
} from './ManageProgramUseCases'

function createMockRepository(): ProgramRepository {
  return {
    getAll: vi.fn().mockResolvedValue([]),
    getMuscleGroups: vi.fn().mockResolvedValue([]),
    createProgram: vi.fn().mockImplementation((input) =>
      Promise.resolve({
        id: 10,
        name: input.name,
        objective: input.objective,
        description: input.description,
        active: true,
        routineCount: 0,
        enrolledClientsCount: 0,
        canGenerate: false,
        canValidate: false,
      }),
    ),
    updateProgram: vi.fn().mockImplementation((id, input) =>
      Promise.resolve({
        id,
        name: input.name ?? 'Programa',
        objective: input.objective ?? 'Objetivo',
        description: input.description ?? 'Desc',
        active: input.active ?? true,
        routineCount: 0,
        enrolledClientsCount: 0,
        canGenerate: false,
        canValidate: false,
      }),
    ),
    setTrainerPermissions: vi.fn().mockResolvedValue(undefined),
    enrollClient: vi.fn().mockResolvedValue(undefined),
    getEnrollmentRequests: vi.fn().mockResolvedValue([]),
    rejectEnrollmentRequest: vi.fn().mockResolvedValue(undefined),
  }
}

describe('Casos de uso de gestión de programas para Admin', () => {
  it('valida campos obligatorios al crear un programa', async () => {
    const repo = createMockRepository()
    const createUseCase = new CreateProgram(repo)

    await expect(
      createUseCase.execute({
        name: '  ',
        objective: 'Obj',
        description: 'Desc',
        muscleGroupIds: [1],
      }),
    ).rejects.toThrow('El nombre del programa es obligatorio.')

    await expect(
      createUseCase.execute({
        name: 'Prog',
        objective: '  ',
        description: 'Desc',
        muscleGroupIds: [1],
      }),
    ).rejects.toThrow('El objetivo del programa es obligatorio.')

    await expect(
      createUseCase.execute({
        name: 'Prog',
        objective: 'Obj',
        description: '   ',
        muscleGroupIds: [1],
      }),
    ).rejects.toThrow('La descripción del programa es obligatoria.')

    await expect(
      createUseCase.execute({
        name: 'Prog',
        objective: 'Obj',
        description: 'Desc',
        muscleGroupIds: [],
      }),
    ).rejects.toThrow('Debes seleccionar al menos un grupo muscular')

    const created = await createUseCase.execute({
      name: '  Fuerza Máxima  ',
      objective: '  Aumentar 1RM  ',
      description: '  Plan avanzado  ',
      muscleGroupIds: [1, 2, 1],
    })

    expect(created.name).toBe('Fuerza Máxima')
    expect(repo.createProgram).toHaveBeenCalledWith({
      name: 'Fuerza Máxima',
      objective: 'Aumentar 1RM',
      description: 'Plan avanzado',
      muscleGroupIds: [1, 2],
    })
  })

  it('valida la consulta de grupos musculares de un programa', async () => {
    const repo = createMockRepository()
    const getGroups = new GetProgramMuscleGroups(repo)

    await expect(getGroups.execute(0)).rejects.toThrow(
      'Identificador de programa no válido',
    )
    await getGroups.execute(3)
    expect(repo.getMuscleGroups).toHaveBeenCalledWith(3)
  })

  it('valida actualización parcial de programas', async () => {
    const repo = createMockRepository()
    const updateUseCase = new UpdateProgram(repo)

    await expect(updateUseCase.execute(0, { name: 'P' })).rejects.toThrow(
      'Identificador de programa no válido',
    )
    await expect(updateUseCase.execute(1, {})).rejects.toThrow(
      'al menos un campo',
    )
    await expect(
      updateUseCase.execute(1, { muscleGroupIds: [] }),
    ).rejects.toThrow('al menos un grupo muscular')

    const updated = await updateUseCase.execute(5, {
      active: false,
      name: '  Programa Actualizado ',
    })
    expect(updated.id).toBe(5)
    expect(repo.updateProgram).toHaveBeenCalledWith(5, {
      active: false,
      name: 'Programa Actualizado',
    })
  })

  it('valida y delega permisos, inscripción directa y solicitudes', async () => {
    const repo = createMockRepository()
    const setPermissions = new SetTrainerProgramPermissions(repo)
    const enrollClient = new AdminEnrollClient(repo)
    const getRequests = new GetAdminEnrollmentRequests(repo)
    const rejectRequest = new RejectAdminEnrollmentRequest(repo)

    await expect(
      setPermissions.execute({
        programId: 0,
        trainerId: 6,
        canGenerate: true,
        canValidate: false,
      }),
    ).rejects.toThrow('Identificador de programa no válido')

    await setPermissions.execute({
      programId: 1,
      trainerId: 6,
      canGenerate: true,
      canValidate: true,
    })
    expect(repo.setTrainerPermissions).toHaveBeenCalledWith({
      programId: 1,
      trainerId: 6,
      canGenerate: true,
      canValidate: true,
    })

    await enrollClient.execute({ programId: 1, clientId: 15, state: 'Activo' })
    expect(repo.enrollClient).toHaveBeenCalledWith({
      programId: 1,
      clientId: 15,
      state: 'Activo',
    })

    await getRequests.execute()
    expect(repo.getEnrollmentRequests).toHaveBeenCalled()

    await rejectRequest.execute(8)
    expect(repo.rejectEnrollmentRequest).toHaveBeenCalledWith(8)
  })
})