import type { AssignmentState } from "../../../../domain/entities/assignments/assignment-state.js";
import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { ClientRoutineSortField } from "../../../gateways/assignments/routine-assignment-gateway.js";
import type { IClientAssignedRoutineResponse } from "../../../models/assignments/client-assigned-routine-response.js";

export interface IListClientRoutinesRequest {
    readonly actor: IUserActor;
    readonly clientId: number;
    // Filtro opcional por estado de la asignación
    readonly state?: AssignmentState;
    readonly sortBy?: ClientRoutineSortField | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
}

export interface IListClientRoutinesResponse {
    readonly clientId: number;
    readonly routines: readonly IClientAssignedRoutineResponse[];
}

export interface IListClientRoutinesInputBoundary {
    execute(
        request: IListClientRoutinesRequest,
        output: IListClientRoutinesOutputBoundary,
    ): Promise<void>;
}
export interface IListClientRoutinesOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IListClientRoutinesResponse): void;
}
