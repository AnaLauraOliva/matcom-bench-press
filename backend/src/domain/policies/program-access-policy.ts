import { Role } from "../entities/role.js";
import { IUserActor } from "../entities/user-actor.js";

export interface IProgramAccessFacts {
    // El entrenador o el jefe de sala tiene permiso de generar en este programa
    readonly hasGenerationPermission: boolean;

    // El entrenador o el jefe de sala tiene permiso de validar en el programa
    // (aunque solo el jefe de sala puede validar rutinas).
    readonly hasValidationPermission: boolean;
}

// Todos los usuarios autenticados pueden consultar el listado de programas.
const ROLES_THAT_CAN_VIEW: readonly Role[] = [
    "ADMIN",
    "TRAINER",
    "HEAD_TRAINER",
    "CLIENT",
];

// Convertir de rol a permiso por rol
export class ProgramAccessPolicy {
    canView(role: Role): boolean {
        return ROLES_THAT_CAN_VIEW.includes(role);
    }
    // Permiso para consultar las rutinas de un programa.
    canConsult(role: Role): boolean {
        return this.canView(role);
    }
    // Se mantiene para listar rutinas por programa
    canAccess(actor: IUserActor, facts: IProgramAccessFacts): boolean {
        switch (actor.role) {
            case "ADMIN":
                return true;
            case "TRAINER":
            case "HEAD_TRAINER":
                return (
                    facts.hasGenerationPermission ||
                    facts.hasValidationPermission
                );
            default:
                return false;
        }
    }
}
