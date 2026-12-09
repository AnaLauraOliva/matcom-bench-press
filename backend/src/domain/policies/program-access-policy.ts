import { Role } from "../entities/role.js";
import { IUserActor } from "../entities/user-actor.js";

export interface IProgramAccessFacts {
    // El entrenador o el jefe de sala tiene permiso de generar en este programa
    readonly hasGenerationPermission: boolean;

    // El jefe de sala tiene permiso de validar en el programa
    readonly hasValidationPermission: boolean;
}
// Permisos posibles, por ahora, el cliente no puede ver el listado de los programas de entrenamiento
export type ProgramAccessScope =
    | { kind: "all" }
    | { kind: "generation"; idTrainer: number }
    | { kind: "any"; idTrainer: number }
    | { kind: "none" };

// Convertir de rol a permiso por rol
export class ProgramAccessPolicy {
    canConsult(role: Role): boolean {
        return (
            role === "ADMIN" || role === "TRAINER" || role === "HEAD_TRAINER"
        );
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
    canAccess(actor: IUserActor, facts: IProgramAccessFacts): boolean {
        switch (actor.role) {
            case "ADMIN":
                return true;
            case "TRAINER":
                return facts.hasGenerationPermission;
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
