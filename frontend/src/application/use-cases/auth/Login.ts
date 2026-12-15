import type { AuthRepository } from '../../ports/AuthRepository'
import type { LoginData, LoginResponse } from '../../dtos/auth'

/**
 * Caso de uso: iniciar sesión con email y contraseña.
 *
 * Delega en el repositorio; no conoce HTTP ni cómo se persiste la sesión.
 */
export class Login {
  private readonly authRepository: AuthRepository

  constructor(authRepository: AuthRepository) {
    this.authRepository = authRepository
  }

  execute(data: LoginData): Promise<LoginResponse> {
    return this.authRepository.login(data)
  }
}