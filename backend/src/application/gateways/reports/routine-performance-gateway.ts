import type {
    IRoutinePerformanceFilters,
    IRoutinePerformanceRoutine,
    IRoutinePerformanceSession,
} from "../../../domain/entities/reports/routine-performance.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import type { IRoutineAccessFacts } from "../../../domain/policies/routines/routine-access-policy.js";
import type { SessionAccessScope } from "../../../domain/policies/sessions/session-policy.js";

export interface IRoutineAccessCheck {
    readonly exists: boolean;
    readonly facts: IRoutineAccessFacts;
}

export interface IRoutinePerformanceGateway {
    programExists(programId: number): Promise<boolean>;
    hasProgramAccess(scope: SessionAccessScope, programId: number): Promise<boolean>;
    checkRoutineAccess(actor: IUserActor, routineId: number): Promise<IRoutineAccessCheck>;
    clientExistsInScope(scope: SessionAccessScope, clientId: number): Promise<boolean>;
    findRoutines(
        scope: SessionAccessScope,
        filters: IRoutinePerformanceFilters,
    ): Promise<readonly IRoutinePerformanceRoutine[]>;
    findSessions(
        scope: SessionAccessScope,
        routineIds: readonly number[],
        filters: IRoutinePerformanceFilters,
    ): Promise<readonly IRoutinePerformanceSession[]>;
}
