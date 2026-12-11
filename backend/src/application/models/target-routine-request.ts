import { IUserActor } from "../../domain/entities/user-actor.js";

export interface ITargetRoutineRequest {
    readonly actor: IUserActor;
    readonly routineId: number;
}

export interface IGetRoutineRequest extends ITargetRoutineRequest {
    readonly includeBlocks: boolean;
}
