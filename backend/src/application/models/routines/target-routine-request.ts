import { IUserActor } from "../../../domain/entities/users/user-actor.js";

export interface ITargetRoutineRequest {
    readonly actor: IUserActor;
    readonly routineId: number;
}

export interface IGetRoutineRequest extends ITargetRoutineRequest {
    readonly includeBlocks: boolean;
}
