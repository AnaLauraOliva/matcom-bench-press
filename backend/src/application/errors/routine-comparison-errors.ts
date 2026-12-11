import type { Role } from "../../domain/entities/role.js";
import { ApplicationError } from "./application-errors.js";

export class RoutineComparisonNotAllowedError extends ApplicationError {
    readonly code = "ROUTINE_COMPARISON_NOT_ALLOWED";
    constructor(actorRole: Role) {
        super(`Un ${actorRole} no tiene permiso para comparar rutinas.`);
    }
}
