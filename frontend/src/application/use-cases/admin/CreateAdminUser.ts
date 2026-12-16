import type {
  AdminUser,
  CreateAdminUserInput,
} from '../../../domain/entities/AdminUser'
import type { AdminUserCommandRepository } from '../../ports/AdminUserRepository'

/**
 * Registra una cuenta nueva desde el panel de administración.
 *
 * Valida y normaliza los campos comunes y los específicos según el rol
 * (`specialty` para entrenadores/jefes de sala; `age`, `gender` e `idLocation`
 * para clientes).
 */
export class CreateAdminUser {
  private readonly repository: AdminUserCommandRepository

  constructor(repository: AdminUserCommandRepository) {
    this.repository = repository
  }

  execute(input: CreateAdminUserInput): Promise<AdminUser> {
    const name = input.name.trim()
    const email = input.email.trim().toLowerCase()
    const phone = input.phone.trim()
    const password = input.password

    if (!name) {
      return Promise.reject(new Error('El nombre es obligatorio.'))
    }
    if (name.length > 100) {
      return Promise.reject(
        new Error('El nombre no puede superar los 100 caracteres.'),
      )
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Promise.reject(new Error('El correo electrónico no es válido.'))
    }
    if (!phone) {
      return Promise.reject(new Error('El teléfono es obligatorio.'))
    }
    if (phone.length > 30) {
      return Promise.reject(
        new Error('El teléfono no puede superar los 30 caracteres.'),
      )
    }
    if (password.length < 8 || password.length > 72) {
      return Promise.reject(
        new Error('La contraseña debe tener entre 8 y 72 caracteres.'),
      )
    }

    switch (input.role) {
      case 'ADMIN':
        return this.repository.createUser({
          name,
          email,
          phone,
          password,
          role: 'ADMIN',
        })

      case 'TRAINER':
      case 'HEAD_TRAINER': {
        const specialty = input.specialty.trim()
        if (!specialty) {
          return Promise.reject(new Error('La especialidad es obligatoria.'))
        }
        if (specialty.length > 100) {
          return Promise.reject(
            new Error('La especialidad no puede superar los 100 caracteres.'),
          )
        }

        return this.repository.createUser({
          name,
          email,
          phone,
          password,
          role: input.role,
          specialty,
        })
      }

      case 'CLIENT': {
        if (!Number.isInteger(input.age) || input.age < 1 || input.age > 120) {
          return Promise.reject(
            new Error('La edad debe ser un entero entre 1 y 120 años.'),
          )
        }
        if (!Number.isInteger(input.idLocation) || input.idLocation <= 0) {
          return Promise.reject(new Error('Debes seleccionar una sede válida.'))
        }

        return this.repository.createUser({
          name,
          email,
          phone,
          password,
          role: 'CLIENT',
          age: input.age,
          gender: input.gender,
          idLocation: input.idLocation,
        })
      }
    }
  }
}