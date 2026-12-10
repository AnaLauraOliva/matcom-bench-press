import {
    IListRoutinesPage,
    INewRoutineData,
    IRoutineFilters,
    IRoutineGateway,
    IRoutinePagination,
    IRoutineWithAccess,
} from "../../application/gateways/routine-gateway.js";
import { IProgramGenerationTarget } from "../../domain/entities/routine-generation.js";
import { IRoutineSummary } from "../../domain/entities/routine-summary.js";
import { IUserActor } from "../../domain/entities/user-actor.js";
import {
    IRoutineAccessFacts,
    RoutineAccessScope,
} from "../../domain/policies/routine-access-policy.js";
import {
    IRoutineBaseRecord,
    IRoutineDataSource,
    IRoutineWithAccessRecord,
} from "../data-sources/routine-data-source.js";

export function toRoutineSummary(record: IRoutineBaseRecord): IRoutineSummary {
    return {
        id: record.idRoutine,
        idCreator: record.idCreator,
        creatorName: record.creatorName,
        creatorSpecialty: record.creatorSpecialty,
        date: record.date,
        programNames: record.programNames,
        parameters: record.parameters,
        name: record.name,
        assignedClientsCount: record.assignedClientsCount,
        validation: record.validation,
    };
}

export function toAccessFacts(
    record: IRoutineWithAccessRecord,
): IRoutineAccessFacts {
    return {
        isAssigned: record.isAssigned,
        hasGenerationPermission: record.hasGenerationPermission,
        hasValidationPermission: record.hasValidationPermission,
    };
}

export class RoutineGatewayImpl implements IRoutineGateway {
    constructor(private readonly dataSource: IRoutineDataSource) {}
    async findManyByProgram(
        programId: number,
        filters: IRoutineFilters,
        pagination: IRoutinePagination,
    ): Promise<IListRoutinesPage> {
        const result = await this.dataSource.findManyByProgram(
            programId,
            filters,
            pagination,
        );
        return {
            routines: result.routines.map(toRoutineSummary),
            total: result.total,
        };
    }
    async findByIdWithAccess(
        actor: IUserActor,
        routineId: number,
    ): Promise<IRoutineWithAccess | null> {
        const record = await this.dataSource.findByIdWithAccess(
            routineId,
            actor,
        );
        return record
            ? {
                  routine: toRoutineSummary(record),
                  facts: toAccessFacts(record),
              }
            : null;
    }
    async findManyByScope(
        scope: RoutineAccessScope,
        pagination: IRoutinePagination,
    ): Promise<IListRoutinesPage> {
        const page = await this.dataSource.findManyByScope(scope, pagination);
        return {
            routines: page.routines.map(toRoutineSummary),
            total: page.total,
        };
    }
    findProgramsForGeneration(
        trainerId: number,
        programIds: readonly number[],
    ): Promise<readonly IProgramGenerationTarget[]> {
        return this.dataSource.findProgramsForGeneration(trainerId, programIds);
    }
    async create(data: INewRoutineData): Promise<IRoutineSummary> {
        const record = await this.dataSource.create(data);
        return toRoutineSummary(record);
    }
    deleteById(routineId: number): Promise<void> {
        return this.dataSource.deleteById(routineId);
    }
    // El async y el await es necesario o lo que se devuelve es la promesa
}
