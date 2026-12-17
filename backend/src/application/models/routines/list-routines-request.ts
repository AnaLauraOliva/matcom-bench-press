import type { RoutineSortField } from "../../gateways/routines/routine-gateway.js";
import { IUserActor } from "../../../domain/entities/users/user-actor.js";

export interface IListRoutinesRequest {
    readonly actor: IUserActor;
    readonly page: number;
    readonly limit: number;
    readonly sortBy?: RoutineSortField | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
}