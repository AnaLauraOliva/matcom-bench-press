import type { AdminUser, CreateAdminUserInput } from '../../domain/entities/AdminUser'

/** Consultas del módulo de administración sobre los usuarios gestionables. */
export interface AdminUserQueryRepository {
  /** Lista administradores, clientes, entrenadores y jefes de sala del gimnasio. */
  getAll(): Promise<AdminUser[]>
}

/** Comandos del módulo de administración sobre los usuarios gestionables. */
export interface AdminUserCommandRepository {
  /** Registra una cuenta nueva del rol indicado desde el panel de administración. */
  createUser(input: CreateAdminUserInput): Promise<AdminUser>

  /** Elimina la cuenta (borrado lógico y anonimización en el backend). */
  deleteUser(idUser: number): Promise<void>

  /** Desactiva la cuenta conservando los datos personales. */
  deactivateUser(idUser: number): Promise<void>
}

/** Contrato unificado del repositorio de usuarios del panel admin (CQRS). */
export interface AdminUserRepository
  extends AdminUserQueryRepository,
    AdminUserCommandRepository {}