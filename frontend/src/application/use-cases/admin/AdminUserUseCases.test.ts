import { describe, expect, it, vi } from 'vitest'

import type { AdminUserRepository } from '../../ports/AdminUserRepository'
import type { AdminUser } from '../../../domain/entities/AdminUser'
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
