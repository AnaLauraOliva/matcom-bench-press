import {
    IProgramFilters,
    IProgramGateway,
    IProgramPage,
    IProgramPagination,
    IProgramWithAccess,
} from "../../../application/gateways/programs/program-gateway.js";
import { ITrainingProgram } from "../../../domain/entities/programs/training-program.js";
import { IUserActor } from "../../../domain/entities/users/user-actor.js";
import {
    IProgramDataSource,
    IProgramRecord,
} from "../../data-sources/programs/program-data-source.js";

// Solo los entrenadores y jefes de sala "atienden" un programa: es verdadero
// cuando están en la tabla de permiso de generación o en la de validación.
// El admin y el cliente siempre reciben false.
export function attends(actor: IUserActor, record: IProgramRecord): boolean {
    switch (actor.role) {
        case "TRAINER":
        case "HEAD_TRAINER":
            return (
                record.hasGenerationPermission ||
                record.hasValidationPermission
            );
        case "ADMIN":
        case "CLIENT":
            return false;
    }
}

export function toTrainingProgram(
    record: IProgramRecord,
    programAttends: boolean,
): ITrainingProgram {
    return {
        programId: record.idProgram,
        name: record.name,
        objective: record.objective,
        description: record.description,
        active: record.active,
        routineCount: record.routineCount,
        enrolledClientsCount: record.enrolledClientsCount,
        attends: programAttends,
    };
}

export class ProgramGatewayImpl implements IProgramGateway {
    constructor(private readonly dataSource: IProgramDataSource) {}
    async findMany(
        actor: IUserActor,
        filters: IProgramFilters,
        pagination: IProgramPagination,
    ): Promise<IProgramPage> {
        const result = await this.dataSource.findMany(
            actor,
            filters,
            pagination,
        );
        return {
            programs: result.records.map((record) =>
                toTrainingProgram(record, attends(actor, record)),
            ),
            total: result.total,
        };
    }
    async findByIdWithAccess(
        actor: IUserActor,
        programId: number,
    ): Promise<IProgramWithAccess | null> {
        const record = await this.dataSource.findByIdWithAccess(
            actor,
            programId,
        );
        return record
            ? {
                  program: toTrainingProgram(
                      record,
                      attends(actor, record),
                  ),
                  facts: {
                      hasGenerationPermission: record.hasGenerationPermission,
                      hasValidationPermission: record.hasValidationPermission,
                  },
              }
            : null;
    }
}
