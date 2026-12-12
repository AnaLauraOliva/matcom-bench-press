import {
    IListPendingRoutinesPage,
    IListRoutinesPage,
    INewRoutineData,
    IRoutineEditState,
    IRoutineFilters,
    IRoutineGateway,
    IRoutinePagination,
    IRoutineWithAccess,
    IUpdateRoutineData,
} from "../../application/gateways/routine-gateway.js";
import { IPendingRoutine } from "../../domain/entities/pending-routine.js";
import {
    IRegisterRoutineValidationResult,
    IRoutineValidationResult,
} from "../../domain/entities/routine-validation-result.js";
import { IProgramGenerationTarget } from "../../domain/entities/routine-generation.js";
import { IRoutineSummary } from "../../domain/entities/routine-summary.js";
import { IUserActor } from "../../domain/entities/user-actor.js";
import {
    IRoutineAccessFacts,
    RoutineAccessScope,
} from "../../domain/policies/routine-access-policy.js";
import {
    IPendingRoutineRecord,
    IRegisterRoutineValidationRecordResult,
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
        hasValidationPermissionInAllPrograms:
            record.hasValidationPermissionInAllPrograms,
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

export function toRoutineValidationResult(
    record: IRegisterRoutineValidationRecordResult,
): IRegisterRoutineValidationResult {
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
                      approved: record.routine.approved,
                      observations: record.routine.observations,
                  } satisfies IRoutineValidationResult,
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
    async registerRoutineValidation(
        idRoutine: number,
        idTrainer: number,
        approved: boolean,
        observations: string,
    ): Promise<IRegisterRoutineValidationResult> {
        const result = await this.dataSource.registerRoutineValidation(
            idRoutine,
            idTrainer,
            approved,
            observations,
        );
        return toRoutineValidationResult(result);
    }
    findProgramsForGeneration(
        trainerId: number,
        programIds: readonly number[],
    ): Promise<readonly IProgramGenerationTarget[]> {
        return this.dataSource.findProgramsForGeneration(trainerId, programIds);
    }
    async findByIdForEdit(
        routineId: number,
    ): Promise<IRoutineEditState | null> {
        const record = await this.dataSource.findByIdForEdit(routineId);
        if (record === null) return null;
        return {
            routine: toRoutineSummary(record),
            programIds: record.programIds,
            exerciseIds: record.exerciseIds,
        };
    }
    async create(data: INewRoutineData): Promise<IRoutineSummary> {
        const record = await this.dataSource.create(data);
        return toRoutineSummary(record);
    }
    async update(
        routineId: number,
        data: IUpdateRoutineData,
    ): Promise<IRoutineSummary> {
        const record = await this.dataSource.update(routineId, data);
        return toRoutineSummary(record);
    }
    deleteById(routineId: number): Promise<void> {
        return this.dataSource.deleteById(routineId);
    }
    // El async y el await es necesario o lo que se devuelve es la promesa
}
