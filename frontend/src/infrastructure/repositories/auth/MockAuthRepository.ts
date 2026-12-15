import type { AuthRepository } from '../../../application/ports/AuthRepository'
import type {
  AuthenticatedUser,
  LoginData,
  LoginResponse,
  RegisterClientData,
  RegisterResponse,
  UserRole,
} from '../../../application/dtos/auth'

const DEMO_ROLES: Record<string, UserRole> = {
  'cliente@demo.com': 'CLIENT',
  'entrenador@demo.com': 'TRAINER',
  'jefe@demo.com': 'HEAD_TRAINER',
  'admin@demo.com': 'ADMIN',
}

const MOCK_TOKEN = 'mock-token'

/**
 * Repositorio de autenticación en memoria para trabajar sin backend.
 *
 * Acepta cualquier contraseña: el correo decide el rol según `DEMO_ROLES`.
 * Los usuarios registrados se conservan hasta recargar la página, lo que
 * permite probar el flujo registro → acceso al panel.
 */
export class MockAuthRepository implements AuthRepository {
  private readonly users = new Map<string, AuthenticatedUser>()
  private nextId = 1

  async login(data: LoginData): Promise<LoginResponse> {
    const email = data.email.trim().toLowerCase()
    // Un correo desconocido se da de alta al vuelo como cliente demo.
    const user =
      this.users.get(email) ??
      this.createUser(email, DEMO_ROLES[email] ?? 'CLIENT')

    this.users.set(email, user)

    return { token: MOCK_TOKEN, user }
  }

  async register(data: RegisterClientData): Promise<RegisterResponse> {
    const email = data.email.trim().toLowerCase()
    const user = this.createUser(email, 'CLIENT', {
      name: data.name,
      phone: data.phone,
    })

    this.users.set(email, user)

    return { user }
  }

  private createUser(
    email: string,
    role: UserRole,
    overrides: { name?: string; phone?: string } = {},
  ): AuthenticatedUser {
    return {
      idUser: this.nextId++,
      name: overrides.name ?? email.split('@')[0],
      email,
      phone: overrides.phone ?? '600000000',
      role,
      active: true,
      registerDate: new Date().toISOString(),
    }
  }
}
