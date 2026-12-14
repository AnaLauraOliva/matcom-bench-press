import type { RoutineSortField } from "../gateways/routine-gateway.js";
import { IUserActor } from "../../domain/entities/user-actor.js";

export interface IListRoutinesRequest {
    readonly actor: IUserActor;
    readonly page: number;
    readonly limit: number;
    readonly sortBy?: RoutineSortField | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
}