import { IUserActor } from "../entities/user-actor.js";
export interface ITrainerViewPermissionFacts {
    // El entrenador tiene permiso de generación en el programa de entrenamiento
    readonly hasGenerationPermission: boolean;
    // El entrenador tiene permiso de validación en el programa de entrenamiento
    readonly hasValidationPermission: boolean;
}
export class ValidatorRoutinesPolicy {
    canView(actor: IUserActor, facts: ITrainerViewPermissionFacts): boolean {
        switch (actor.role) {
            case "ADMIN":
                return true;
            case "CLIENT":
                return false;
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
