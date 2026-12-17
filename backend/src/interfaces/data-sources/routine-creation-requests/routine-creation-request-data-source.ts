import type {
    IRoutineCreationRequestFilters,
    IProgramStatus,
} from "../../../application/gateways/routine-creation-requests/routine-creation-request-gateway.js";
import type {
    IRoutineCreationRequest,
    IRoutineCreationRequestProgram,
    RoutineCreationRequestState,
} from "../../../domain/entities/routine-creation-requests/routine-creation-request.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";

export interface IRoutineCreationRequestRecord
    extends Omit<IRoutineCreationRequest, "id" | "programs"> {
    readonly idRequest: number;
    readonly programs: readonly IRoutineCreationRequestProgram[];
}

export interface IRoutineCreationRequestDataSource {
    findPrograms(programIds: readonly number[]): Promise<IProgramStatus[]>;
    hasValidationPermissionInAll(
        headTrainerId: number,
        programIds: readonly number[],
    ): Promise<boolean>;
    hasGenerationPermissionInAll(
        trainerId: number,
        programIds: readonly number[],
    ): Promise<boolean>;
    create(
        headTrainerId: number,
        message: string,
        programIds: readonly number[],
        date: Date,
    ): Promise<IRoutineCreationRequestRecord>;
    findVisible(
        actor: IUserActor,
        filters: IRoutineCreationRequestFilters,
    ): Promise<IRoutineCreationRequestRecord[]>;
    findById(id: number): Promise<IRoutineCreationRequestRecord | null>;
    changeState(
        id: number,
        expectedState: RoutineCreationRequestState,
        newState: RoutineCreationRequestState,
    ): Promise<IRoutineCreationRequestRecord | null>;
}
