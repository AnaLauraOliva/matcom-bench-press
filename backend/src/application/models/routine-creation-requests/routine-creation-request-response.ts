import type {
    IRoutineCreationRequest,
    IRoutineCreationRequestProgram,
    RoutineCreationRequestState,
} from "../../../domain/entities/routine-creation-requests/routine-creation-request.js";

export interface IRoutineCreationRequestResponse {
    readonly id: number;
    readonly headTrainerId: number;
    readonly headTrainerName: string;
    readonly message: string;
    readonly programs: readonly IRoutineCreationRequestProgram[];
    readonly state: RoutineCreationRequestState;
    readonly date: Date;
}

export function toRoutineCreationRequestResponse(
    request: IRoutineCreationRequest,
): IRoutineCreationRequestResponse {
    return {
        id: request.id,
        headTrainerId: request.headTrainerId,
        headTrainerName: request.headTrainerName,
        message: request.message,
        programs: request.programs.map((program) => ({
            id: program.id,
            name: program.name,
        })),
        state: request.state,
        date: request.date,
    };
}
