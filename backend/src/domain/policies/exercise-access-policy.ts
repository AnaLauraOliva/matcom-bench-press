// Quién puede hacer qué con el banco de ejercicios.
const MANAGER_ROLES: ReadonlySet<string> = new Set(['TRAINER', 'HEAD_TRAINER', 'ADMIN']);
const VIEWER_ROLES: ReadonlySet<string> = new Set(['TRAINER', 'CLIENT', 'HEAD_TRAINER', 'ADMIN']);

export class ExerciseAccessPolicy {
  // Crear, editar y eliminar ejercicios: solo entrenadores.
  canManage(role: string): boolean {
    return MANAGER_ROLES.has(role);
  }

  // Consultar el banco: entrenadores y clientes.
  canView(role: string): boolean {
    return VIEWER_ROLES.has(role);
  }
}
