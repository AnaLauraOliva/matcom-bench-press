import type {
    IRoutineAssignmentRequest,
    RoutineAssignmentRequestType,
} from "../../../domain/entities/assignments/routine-assignment-request.js";

export interface IRoutineAssignmentRequestResponse {
    readonly id: number;
    readonly clientId: number;
    readonly clientName: string;
    readonly routineId: number;
    readonly routineName: string;
    readonly date: Date;
    readonly type: RoutineAssignmentRequestType;
}

export function toRoutineAssignmentRequestResponse(
    request: IRoutineAssignmentRequest,
): IRoutineAssignmentRequestResponse {
    return {
        id: request.id,
        clientId: request.clientId,
        clientName: request.clientName,
        routineId: request.routineId,
        routineName: request.routineName,
        date: request.date,
        type: request.type,
    };
}
