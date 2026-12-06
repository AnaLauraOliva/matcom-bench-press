import { IRoutineSummary } from "../../domain/entities/routine-summary.js";
import { IUserActor } from "../../domain/entities/user-actor.js";
import {
    IRoutineAccessFacts,
    RoutineAccessScope,
} from "../../domain/policies/routine-access-policy.js";

export interface IRoutineWithAccess {
    readonly routine: IRoutineSummary;
    readonly facts: IRoutineAccessFacts;
}
// Comentado el elemento necesario para paginación
export interface IListRoutinesPage {
    readonly routines: readonly IRoutineSummary[];
    // readonly total: number;
}

export interface IRoutineGateway {
    findByIdWithAccess(
        actor: IUserActor,
        routineId: number,
    ): Promise<IRoutineWithAccess | null>;
    findManyByScope(
        scope: RoutineAccessScope,
        // pagination: { page: number; limit: number },
    ): Promise<IListRoutinesPage>;
}
