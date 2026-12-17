import type { IRoutineCreationRequest } from "../../entities/routine-creation-requests/routine-creation-request.js";
import type { Role } from "../../entities/users/role.js";
import type { IUserActor } from "../../entities/users/user-actor.js";

// Reglas de negocio de las solicitudes para crear una rutina.
export class RoutineCreationRequestPolicy {
    // Solo un jefe de sala puede pedir que se elabore una rutina nueva.
    canCreate(role: Role): boolean {
        return role === "HEAD_TRAINER";
    }

    // Los clientes no participan en este flujo: ni ven ni gestionan solicitudes.
    canList(role: Role): boolean {
        return (
            role === "ADMIN" ||
            role === "TRAINER" ||
            role === "HEAD_TRAINER"
        );
    }

    // Puede aceptarla un admin o un entrenador/jefe de sala con permiso de
    // generación en todos los programas de la solicitud (el permiso se valida
    // contra la base de datos en el caso de uso).
    canAccept(role: Role): boolean {
        return (
            role === "ADMIN" ||
            role === "TRAINER" ||
            role === "HEAD_TRAINER"
        );
    }

    // Cancelar es exclusivo del jefe de sala que creó la solicitud o de un admin.
    canCancel(actor: IUserActor, request: IRoutineCreationRequest): boolean {
        return (
            actor.role === "ADMIN" ||
            (actor.role === "HEAD_TRAINER" &&
                request.headTrainerId === actor.idUser)
        );
    }
}
