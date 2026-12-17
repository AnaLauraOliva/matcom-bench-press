import type { IUserActor } from '../../entities/users/user-actor.js';

// Quién puede hacer qué con el banco de ejercicios.
const MANAGER_ROLES: ReadonlySet<string> = new Set(['TRAINER', 'HEAD_TRAINER', 'ADMIN']);
const VIEWER_ROLES: ReadonlySet<string> = new Set(['TRAINER', 'CLIENT', 'HEAD_TRAINER', 'ADMIN']);

export class ExerciseAccessPolicy {
  // Crear ejercicios (y requisito previo para editar o eliminar): entrenadores y administrador.
  canManage(role: string): boolean {
    return MANAGER_ROLES.has(role);
  }

  // Editar y eliminar: cada entrenador solo los suyos; el administrador, cualquiera.
  canModify(actor: IUserActor, creatorId: number): boolean {
    if (!this.canManage(actor.role)) return false;
    return actor.role === 'ADMIN' || actor.idUser === creatorId;
  }

  // Consultar el banco: entrenadores y clientes.
  canView(role: string): boolean {
    return VIEWER_ROLES.has(role);
  }
}
