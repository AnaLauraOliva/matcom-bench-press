import type { IUserActor } from "../entities/user-actor.js";
import type { RoutineValidationStatus } from "../entities/routine-summary.js";

// Reglas de negocio de la asignación de rutinas a clientes
export class RoutineAssignmentPolicy {
    // Quién puede asignar: todos los roles de gestión. Un cliente no asigna rutinas
    // (Además, el interactor exige que el actor tenga acceso a la rutina)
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

    // Qué rutinas se pueden asignar: solo las aprobadas
    isAssignable(status: RoutineValidationStatus): boolean {
        return status === "Aprobada";
    }
}
