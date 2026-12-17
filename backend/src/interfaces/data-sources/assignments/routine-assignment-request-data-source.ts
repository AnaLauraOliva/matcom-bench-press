import type {
    IRoutineAssignmentRequestFilters,
    IRoutineAssignmentRequestStatus,
} from "../../../application/gateways/assignments/routine-assignment-request-gateway.js";
import type {
    IRoutineAssignmentRequest,
    RoutineAssignmentRequestType,
} from "../../../domain/entities/assignments/routine-assignment-request.js";
import type { IRequestableRoutine } from "../../../domain/entities/assignments/requestable-routine.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";

export interface IRoutineAssignmentRequestRecord
    extends Omit<IRoutineAssignmentRequest, "id"> {
    readonly idRequest: number;
}

export interface IRoutineAssignmentRequestDataSource {
    isActiveClient(idClient: number): Promise<boolean>;
    findRoutinesSharingActiveProgram(
        idClient: number,
    ): Promise<readonly IRequestableRoutine[]>;
    findRoutine(
        idRoutine: number,
    ): Promise<IRoutineAssignmentRequestStatus | null>;
    isRoutineAssigned(idClient: number, idRoutine: number): Promise<boolean>;
    findSharedPrograms(idClient: number, idRoutine: number): Promise<number[]>;
    hasPermissionInAllPrograms(
        idTrainer: number,
        programIds: readonly number[],
    ): Promise<boolean>;
    exists(idClient: number, idRoutine: number): Promise<boolean>;
    create(
        idClient: number,
        idRoutine: number,
        date: Date,
        type: RoutineAssignmentRequestType,
    ): Promise<IRoutineAssignmentRequestRecord | null>;
    findVisible(
        actor: IUserActor,
        filters: IRoutineAssignmentRequestFilters,
    ): Promise<IRoutineAssignmentRequestRecord[]>;
    deleteById(idRequest: number, actor: IUserActor): Promise<boolean>;
}
