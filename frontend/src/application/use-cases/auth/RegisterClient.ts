import type { AuthRepository } from '../../ports/AuthRepository'
import type {
  RegisterClientData,
  RegisterResponse,
} from '../../dtos/auth'

/**
 * Caso de uso: registrar un cliente nuevo.
 *
 * Envía los datos del formulario al repositorio; la interfaz ya validó género
 * y sede antes de llamar aquí.
 */
export class RegisterClient {
  private readonly authRepository: AuthRepository

  constructor(authRepository: AuthRepository) {
    this.authRepository = authRepository
  }

  execute(data: RegisterClientData): Promise<RegisterResponse> {
    return this.authRepository.register(data)
  }
}