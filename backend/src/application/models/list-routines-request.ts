import { IUserActor } from "../../domain/entities/user-actor.js";

export interface IListRoutinesRequest {
    readonly actor: IUserActor;
    //readonly page: number;
    //readonly limit: number;
    // Elementos necesarios para paginación comentados
}