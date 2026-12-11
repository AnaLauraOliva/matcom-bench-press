import type { Role } from "../entities/role.js";
import { IUserActor } from "../entities/user-actor.js";

// Lo que hay que saber de un usuario respecto a una rutina para decidir si puede verla.

export interface IRoutineAccessFacts {
    // El cliente tiene la rutina asignada
    readonly isAssigned: boolean;
    // El entrenador o jefe de sala tiene permiso de crear rutinas en uno de los programas de entrenamiento a los que corresponde la rutina
    readonly hasGenerationPermission: boolean;
    // El jefe de sala tiene permiso de validar rutinas en uno de los programas de entrenamiento a lo que corresponde
    readonly hasValidationPermission: boolean;
    // El jefe de sala tiene permiso de validar en TODOS los programas a los
    // que pertenece la rutina. Solo se usa en la funcionalidad de validación
    // (aceptar, rechazar y listar pendientes).
    readonly hasValidationPermissionInAllPrograms: boolean;
}

export type RoutineAccessScope =
    | { kind: "all" }
    | { kind: "assigned"; idClient: number }
    | { kind: "generation"; idTrainer: number }
    | { kind: "any"; idTrainer: number };

export class RoutineAccessPolicy {
    scopeFor(actor: IUserActor): RoutineAccessScope {
        switch (actor.role) {
            case "ADMIN":
                return { kind: "all" };
            case "CLIENT":
                return { kind: "assigned", idClient: actor.idUser };
            case "TRAINER":
                return { kind: "generation", idTrainer: actor.idUser };
            case "HEAD_TRAINER":
                return { kind: "any", idTrainer: actor.idUser };
        }
    }

    canAccess(actor: IUserActor, facts: IRoutineAccessFacts): boolean {
        switch(actor.role){
            case "ADMIN":
                return true;
            case "CLIENT":
                return facts.isAssigned;
            case "TRAINER":
                return facts.hasGenerationPermission;
            case "HEAD_TRAINER":
                return facts.hasGenerationPermission || facts.hasValidationPermission;
        }
    }
}
