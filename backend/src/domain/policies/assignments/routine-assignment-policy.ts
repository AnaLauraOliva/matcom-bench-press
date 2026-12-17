import type { IUserActor } from "../../entities/users/user-actor.js";
import type { RoutineValidationStatus } from "../../entities/routines/routine-summary.js";

// Reglas de negocio de la asignación de rutinas a clientes
export class RoutineAssignmentPolicy {
    // Quién puede asignar, desasignar o cambiar el estado de una asignación:
    // los roles de gestión. Un cliente no gestiona asignaciones
    // (Además, los interactores exigen que el actor tenga acceso a la rutina)
    canAssign(actor: IUserActor): boolean {
        switch (actor.role) {
            case "ADMIN":
            case "TRAINER":
            case "HEAD_TRAINER":
                return true;
            case "CLIENT":
                return false;
        }
    }

    // Quién puede consultar las rutinas asignadas al un cliente concreto
    // El cliente ve las suyas con GET /api/routines
    canViewClientAssignments(actor: IUserActor): boolean {
        switch (actor.role) {
            case "ADMIN":
            case "TRAINER":
            case "HEAD_TRAINER":
                return true;
            case "CLIENT":
                return false;
        }
    }

    // Qué rutinas se pueden asignar: solo las aprobadas
    isAssignable(status: RoutineValidationStatus): boolean {
        return status === "Aprobada";
    }
}
