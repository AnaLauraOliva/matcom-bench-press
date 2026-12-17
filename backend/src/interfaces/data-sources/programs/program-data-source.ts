import {
    IProgramFilters,
    IProgramPagination,
} from "../../../application/gateways/programs/program-gateway.js";
import { IUserActor } from "../../../domain/entities/users/user-actor.js";

export interface IProgramRecord {
    readonly idProgram: number;
    readonly name: string;
    readonly objective: string;
    readonly description: string;
    readonly active: boolean;
    readonly routineCount: number;
    readonly enrolledClientsCount: number;
    readonly hasGenerationPermission: boolean;
    readonly hasValidationPermission: boolean;
}

export interface IProgramRecordPage {
    readonly records: readonly IProgramRecord[];
    readonly total: number;
}

export interface IProgramDataSource {
    findMany(
        actor: IUserActor,
        filters: IProgramFilters,
        pagination: IProgramPagination,
    ): Promise<IProgramRecordPage>;
    findByIdWithAccess(
        actor: IUserActor,
        programId: number,
    ): Promise<IProgramRecord | null>;
}
