import type {
  LoginData,
  LoginResponse,
  RegisterClientData,
  RegisterResponse,
} from '../dtos/auth'

/**
 * Contrato de autenticación: iniciar sesión y registrar clientes.
 *
 * Tanto el adaptador HTTP como el mock implementan estas firmas, de modo que
 * los casos de uso no dependen de la red.
 */
export interface AuthRepository {
  login(data: LoginData): Promise<LoginResponse>

  register(data: RegisterClientData): Promise<RegisterResponse>
}