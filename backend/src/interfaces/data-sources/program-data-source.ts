import {
    IProgramFilters,
    IProgramPagination,
} from "../../application/gateways/program-gateway.js";
import { IUserActor } from "../../domain/entities/user-actor.js";
import { ProgramAccessScope } from "../../domain/policies/program-access-policy.js";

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
    findManyByScope(
        scope: ProgramAccessScope,
        filters: IProgramFilters,
        pagination: IProgramPagination,
    ): Promise<IProgramRecordPage>;
    findByIdWithAccess(
        idProgram: number,
        actor: IUserActor,
    ): Promise<IProgramRecord | null>;
}
