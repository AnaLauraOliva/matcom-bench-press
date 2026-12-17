import type { Role } from "../../entities/users/role.js";
import type { IUserActor } from "../../entities/users/user-actor.js";

// Reglas de quién puede crear, consultar y eliminar solicitudes de asignación.
export class RoutineAssignmentRequestPolicy {
    // Solo un cliente puede pedir que se le asigne una rutina.
    canCreate(role: Role): boolean {
        return role === "CLIENT";
    }

    // Un cliente solo puede solicitar la asignación para sí mismo.
    canCreateFor(actor: IUserActor, clientId: number): boolean {
        return this.canCreate(actor.role) && actor.idUser === clientId;
    }

    // Todos los roles autenticados ven algún subconjunto del historial.
    canList(role: Role): boolean {
        return (
            role === "ADMIN" ||
            role === "TRAINER" ||
            role === "HEAD_TRAINER" ||
            role === "CLIENT"
        );
    }

    // Rechazar una solicitud es equivalente a gestionar asignaciones: ADMIN puede
    // rechazar cualquiera, el cliente dueño cancelar la suya y un entrenador o jefe
    // de sala las rutinas cuyos programas comparte y atiende por completo.
    canDelete(role: Role): boolean {
        return (
            role === "ADMIN" ||
            role === "CLIENT" ||
            role === "TRAINER" ||
            role === "HEAD_TRAINER"
        );
    }
}
