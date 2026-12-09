import {
    IProgramFilters,
    IProgramGateway,
    IProgramPage,
    IProgramPagination,
    IProgramWithAccess,
} from "../../application/gateways/program-gateway.js";
import {
    ITrainingProgram,
    ITrainingProgramPermission,
} from "../../domain/entities/training-program.js";
import { IUserActor } from "../../domain/entities/user-actor.js";
import {
    ProgramAccessScope,
} from "../../domain/policies/program-access-policy.js";
import {
    IProgramDataSource,
    IProgramRecord,
} from "../data-sources/program-data-source.js";

export function toTrainingProgram(
    record: IProgramRecord,
    permissions: ITrainingProgramPermission,
): ITrainingProgram {
    return {
        programId: record.idProgram,
        name: record.name,
        objective: record.objective,
        description: record.description,
        active: record.active,
        routineCount: record.routineCount,
        enrolledClientsCount: record.enrolledClientsCount,
        permissions: permissions,
    };
}

export function permissionsForScope(
    scope: ProgramAccessScope,
    record: IProgramRecord,
): ITrainingProgramPermission {
    switch (scope.kind) {
        case "all":
            return {
                canGenerate: true,
                canValidate: true,
            };
        case "generation":
            return {
                canGenerate: true,
                canValidate: record.hasValidationPermission,
            };
        case "any":
            return {
                canGenerate: record.hasGenerationPermission,
                canValidate: record.hasValidationPermission,
            };
        case "none":
            return {
                canGenerate: false,
                canValidate: false,
            };
    }
}
function permissionsForActor(
    actor: IUserActor,
    record: IProgramRecord,
): ITrainingProgramPermission {
    switch (actor.role) {
        case "ADMIN":
            return { canGenerate: true, canValidate: true };
        case "TRAINER":
        case "HEAD_TRAINER":
            return {
                canGenerate: record.hasGenerationPermission,
                canValidate: record.hasValidationPermission,
            };
        case "CLIENT":
            return { canGenerate: false, canValidate: false };
    }
}
export class ProgramGatewayImpl implements IProgramGateway {
    constructor(private readonly dataSource: IProgramDataSource) {}
    async findManyByScope(
        scope: ProgramAccessScope,
        filters: IProgramFilters,
        pagination: IProgramPagination,
    ): Promise<IProgramPage> {
        const result = await this.dataSource.findManyByScope(
            scope,
            filters,
            pagination,
        );
        return {
            programs: result.records.map((record) =>
                toTrainingProgram(record, permissionsForScope(scope, record)),
            ),
            total: result.total,
        };
    }
    async findByIdWithAccess(
        actor: IUserActor,
        programId: number,
    ): Promise<IProgramWithAccess | null> {
        const record = await this.dataSource.findByIdWithAccess(
            programId,
            actor,
        );
        return record
            ? {
                  program: toTrainingProgram(
                      record,
                      permissionsForActor(actor, record),
                  ),
                  facts: {
                      hasGenerationPermission: record.hasGenerationPermission,
                      hasValidationPermission: record.hasValidationPermission,
                  },
              }
            : null;
    }
}
