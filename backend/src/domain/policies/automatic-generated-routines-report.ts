import type { IUserActor } from "../entities/user-actor.js";

export interface ITrainerViewPermissionFacts {
    // El entrenador tiene permiso de generación en el programa de entrenamiento
    readonly hasGenerationPermission: boolean;
    // El entrenador tiene permiso de validación en el programa de entrenamiento
    readonly hasValidationPermission: boolean;
}

// Un reporte de las rutinas generadas automáticamente en un programa solo lo
// consultan el ADMIN o los entrenadores con algún permiso sobre ese programa.
export class AutomaticGeneratedRoutinesReportPolicy {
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
