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
}
