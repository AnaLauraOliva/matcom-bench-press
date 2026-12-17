import type { IUserActor } from "../../entities/users/user-actor.js";

export class RoutineComparisonPolicy {
    // Comparar rutinas es una herramienta de análisis para el personal
    // Además, cada rutina comparada debe ser visible para el actor (lo exige el interactor)
    canCompare(actor: IUserActor): boolean {
        switch (actor.role) {
            case "ADMIN":
            case "TRAINER":
            case "HEAD_TRAINER":
                return true;
            case "CLIENT":
                return false;
        }
    }
}
