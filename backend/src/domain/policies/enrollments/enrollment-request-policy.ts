import type { Role } from "../../entities/users/role.js";
import type { IUserActor } from "../../entities/users/user-actor.js";

// Reglas de quién puede crear, consultar y eliminar solicitudes de inscripción.
export class EnrollmentRequestPolicy {
    // Solo un cliente puede pedir inscribirse en un programa.
    canCreate(role: Role): boolean {
        return role === "CLIENT";
    }

    // Un cliente solo puede solicitar su propia inscripción.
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

    // Rechazar una solicitud es equivalente a gestionar inscripciones: ADMIN puede
    // rechazar cualquiera, el cliente dueño cancelar la suya y un entrenador o jefe
    // de sala las de los programas que atiende (el alcance se valida al borrar).
    canDelete(role: Role): boolean {
        return (
            role === "ADMIN" ||
            role === "CLIENT" ||
            role === "TRAINER" ||
            role === "HEAD_TRAINER"
        );
    }
}
