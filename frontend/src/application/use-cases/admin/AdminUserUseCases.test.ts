import { describe, expect, it, vi } from 'vitest'

import type { AdminUserRepository } from '../../ports/AdminUserRepository'
import type {
  AdminUser,
  CreateAdminUserInput,
} from '../../../domain/entities/AdminUser'
import { CreateAdminUser } from './CreateAdminUser'
import { DeleteAdminUser } from './DeleteAdminUser'
import { DeactivateAdminUser } from './DeactivateAdminUser'
import { GetAdminUsers } from './GetAdminUsers'

const CLIENT: AdminUser = {
  idUser: 7,
  name: 'Ana Pérez',
  email: 'ana@gym.test',
  phone: '+5355550007',
  role: 'CLIENT',
  active: true,
  registerDate: '2026-10-02',
  detail: 'Sede Centro',
}

function createRepository() {
  return {
    getAll: vi.fn<() => Promise<AdminUser[]>>().mockResolvedValue([CLIENT]),
    createUser: vi
      .fn<(input: CreateAdminUserInput) => Promise<AdminUser>>()
      .mockResolvedValue(CLIENT),
    deleteUser: vi.fn<(id: number) => Promise<void>>().mockResolvedValue(undefined),
    deactivateUser: vi
      .fn<(id: number) => Promise<void>>()
      .mockResolvedValue(undefined),
  } satisfies AdminUserRepository
}

describe('Casos de uso de administración de usuarios', () => {
  it('devuelve el listado del repositorio', async () => {
    const repository = createRepository()

    const users = await new GetAdminUsers(repository).execute()

    expect(users).toEqual([CLIENT])
    expect(repository.getAll).toHaveBeenCalledTimes(1)
  })

  it('valida y normaliza los campos al crear usuarios según el rol', async () => {
    const repository = createRepository()
    const createUseCase = new CreateAdminUser(repository)

    await expect(
      createUseCase.execute({
        name: '  ',
        email: 'admin@gym.test',
        phone: '55501010',
        password: 'Password123!',
        role: 'ADMIN',
      }),
    ).rejects.toThrow('El nombre es obligatorio')

    await expect(
      createUseCase.execute({
        name: 'Satoru',
        email: 'sin-arroba',
        phone: '55501010',
        password: 'Password123!',
        role: 'ADMIN',
      }),
    ).rejects.toThrow('correo electrónico no es válido')

    await expect(
      createUseCase.execute({
        name: 'Satoru',
        email: 'satoru@gym.test',
        phone: '55501010',
        password: 'corta',
        role: 'ADMIN',
      }),
    ).rejects.toThrow('entre 8 y 72 caracteres')

    await expect(
      createUseCase.execute({
        name: 'Carlos',
        email: 'carlos@gym.test',
        phone: '55501011',
        password: 'Password123!',
        role: 'TRAINER',
        specialty: '   ',
      }),
    ).rejects.toThrow('La especialidad es obligatoria')

    await expect(
      createUseCase.execute({
        name: 'Ana',
        email: 'ana@gym.test',
        phone: '55501012',
        password: 'Password123!',
        role: 'CLIENT',
        age: 0,
        gender: 'FEMENINO',
        idLocation: 1,
      }),
    ).rejects.toThrow('entre 1 y 120 años')

    await expect(
      createUseCase.execute({
        name: 'Ana',
        email: 'ana@gym.test',
        phone: '55501012',
        password: 'Password123!',
        role: 'CLIENT',
        age: 24,
        gender: 'FEMENINO',
        idLocation: 0,
      }),
    ).rejects.toThrow('sede válida')

    expect(repository.createUser).not.toHaveBeenCalled()

    await createUseCase.execute({
      name: '  Carlos Pérez  ',
      email: '  CARLOS@GYM.TEST ',
      phone: ' 55501011 ',
      password: 'Password123!',
      role: 'HEAD_TRAINER',
      specialty: '  Fuerza e hipertrofia  ',
    })

    expect(repository.createUser).toHaveBeenCalledWith({
      name: 'Carlos Pérez',
      email: 'carlos@gym.test',
      phone: '55501011',
      password: 'Password123!',
      role: 'HEAD_TRAINER',
      specialty: 'Fuerza e hipertrofia',
    })
  })

  it('elimina la cuenta indicada', async () => {
    const repository = createRepository()

    await new DeleteAdminUser(repository).execute(7)

    expect(repository.deleteUser).toHaveBeenCalledWith(7)
  })

  it('desactiva la cuenta indicada', async () => {
    const repository = createRepository()

    await new DeactivateAdminUser(repository).execute(7)

    expect(repository.deactivateUser).toHaveBeenCalledWith(7)
  })

  it('rechaza identificadores no válidos antes de llamar al repositorio', async () => {
    const repository = createRepository()
    const deleteUseCase = new DeleteAdminUser(repository)
    const deactivateUseCase = new DeactivateAdminUser(repository)

    for (const invalidId of [0, -1, 1.5, Number.NaN]) {
      await expect(deleteUseCase.execute(invalidId)).rejects.toThrow(
        'Identificador de usuario no válido',
      )
      await expect(deactivateUseCase.execute(invalidId)).rejects.toThrow(
        'Identificador de usuario no válido',
      )
    }

    expect(repository.deleteUser).not.toHaveBeenCalled()
    expect(repository.deactivateUser).not.toHaveBeenCalled()
  })
})