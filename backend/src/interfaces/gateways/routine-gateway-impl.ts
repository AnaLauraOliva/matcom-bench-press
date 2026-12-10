import {
    IAcceptRoutineResult,
    IListPendingRoutinesPage,
    IListRoutinesPage,
    IRoutineFilters,
    IRoutineGateway,
    IRoutinePagination,
    IRoutineWithAccess,
} from "../../application/gateways/routine-gateway.js";
import { IAcceptedRoutine } from "../../domain/entities/accepted-routine.js";
import { IPendingRoutine } from "../../domain/entities/pending-routine.js";
import { IRoutineSummary } from "../../domain/entities/routine-summary.js";
import { IUserActor } from "../../domain/entities/user-actor.js";
import {
    IRoutineAccessFacts,
    RoutineAccessScope,
} from "../../domain/policies/routine-access-policy.js";
import {
    IAcceptRoutineRecordResult,
    IPendingRoutineRecord,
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

export function toPendingRoutine(
    record: IPendingRoutineRecord,
): IPendingRoutine {
    return {
        id: record.idRoutine,
        name: record.name,
        date: record.date,
        program: {
            id: record.idProgram,
            name: record.programName,
        },
        creator: {
            id: record.idCreator,
            name: record.creatorName,
        },
    };
}

export function toAcceptedRoutine(
    record: IAcceptRoutineRecordResult,
): IAcceptRoutineResult {
    return {
        outcome: record.outcome,
        routine:
            record.routine === null
                ? null
                : {
                      id: record.routine.idRoutine,
                      name: record.routine.name,
                      validationDate: record.routine.validationDate,
                      validator: {
                          id: record.routine.idValidator,
                          name: record.routine.validatorName,
                      },
                  } satisfies IAcceptedRoutine,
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
    async findPendingByValidationPermission(
        idTrainer: number,
        pagination: IRoutinePagination,
    ): Promise<IListPendingRoutinesPage> {
        const page = await this.dataSource.findPendingByValidationPermission(
            idTrainer,
            pagination,
        );
        return {
            routines: page.routines.map(toPendingRoutine),
            total: page.total,
        };
    }
    async acceptRoutine(
        idRoutine: number,
        idTrainer: number,
    ): Promise<IAcceptRoutineResult> {
        const result = await this.dataSource.acceptRoutine(
            idRoutine,
            idTrainer,
        );
        return toAcceptedRoutine(result);
    }
    // El async y el await es necesario o lo que se devuelve es la promesa
}
