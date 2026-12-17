import { Role } from "../../entities/users/role.js";
import { IUserActor } from "../../entities/users/user-actor.js";

export interface IProgramAccessFacts {
    // El entrenador o el jefe de sala tiene permiso de generar en este programa
    readonly hasGenerationPermission: boolean;

    // El entrenador o el jefe de sala tiene permiso de validar en el programa
    // (aunque solo el jefe de sala puede validar rutinas).
    readonly hasValidationPermission: boolean;
}

export type ProgramAccessScope =
    | { kind: "all" }
    | { kind: "generation"; idTrainer: number }
    | { kind: "any"; idTrainer: number }
    | { kind: "none" };
    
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
    // Solo el administrador crea, edita programas y gestiona permisos/inscripciones (al menos por ahora)
    canManage(role: Role): boolean {
        return role === "ADMIN";
    }
    scopeFor(actor: IUserActor): ProgramAccessScope {
        switch (actor.role) {
            case "ADMIN":
                return { kind: "all" };
            case "TRAINER":
                return { kind: "generation", idTrainer: actor.idUser };
            case "HEAD_TRAINER":
                return { kind: "any", idTrainer: actor.idUser };
            default:
                return { kind: "none" };
        }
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
            // El cliente puede consultar las rutinas del programa; el filtro
            // assignment del listado limita lo que ve a sus asignaciones.
            case "CLIENT":
                return true;
            default:
                return false;
        }
    }
}
