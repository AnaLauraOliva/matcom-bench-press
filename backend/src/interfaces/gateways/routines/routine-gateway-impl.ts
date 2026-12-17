import {
    IListPendingRoutinesPage,
    IListRoutinesPage,
    INewRoutineData,
    IPendingRoutineSort,
    IRoutineEditState,
    IRoutineFilters,
    IRoutineGateway,
    IRoutinePagination,
    IRoutineValidationHistoryFilters,
    IRoutineValidationHistoryPage,
    IRoutineWithAccess,
    IUpdateRoutineData,
} from "../../../application/gateways/routines/routine-gateway.js";
import { IPendingRoutine } from "../../../domain/entities/validation/pending-routine.js";
import {
    IRegisterRoutineValidationResult,
    IRoutineValidationResult,
} from "../../../domain/entities/validation/routine-validation-result.js";
import { IRoutineValidationHistoryEntry } from "../../../domain/entities/validation/routine-validation-history.js";
import { IProgramGenerationTarget } from "../../../domain/entities/routines/routine-generation.js";
import {
    IRoutineSummary,
    isRoutineValidationStatus,
} from "../../../domain/entities/routines/routine-summary.js";
import { IUserActor } from "../../../domain/entities/users/user-actor.js";
import {
    IRoutineAccessFacts,
    RoutineAccessScope,
} from "../../../domain/policies/routines/routine-access-policy.js";
import {
    IPendingRoutineRecord,
    IRegisterRoutineValidationRecordResult,
    IRoutineBaseRecord,
    IRoutineDataSource,
    IRoutineValidationHistoryRecord,
    IRoutineWithAccessRecord,
} from "../../data-sources/routines/routine-data-source.js";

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
        automaticGeneration: record.automaticGeneration,
        isDeleted: record.isDeleted,
        validation: record.validation,
        ...(record.assignmentState !== undefined
            ? { assignmentState: record.assignmentState }
            : {}),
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
                : ({
                      id: record.routine.idRoutine,
                      name: record.routine.name,
                      validationDate: record.routine.validationDate,
                      validator: {
                          id: record.routine.idValidator,
                          name: record.routine.validatorName,
                      },
                      approved: record.routine.approved,
                      observations: record.routine.observations,
                  } satisfies IRoutineValidationResult),
    };
}

function toRoutineValidationHistoryEntry(
    record: IRoutineValidationHistoryRecord,
): IRoutineValidationHistoryEntry {
    if (!isRoutineValidationStatus(record.state)) {
        throw new Error(
            `Estado de validación desconocido "${record.state}".`,
        );
    }
    return {
        id: record.idValidation,
        routineId: record.idRoutine,
        state: record.state,
        date: record.date,
        actorId: record.idActor,
        actorName: record.actorName,
        observations: record.observations,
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
        order?: IPendingRoutineSort,
    ): Promise<IListPendingRoutinesPage> {
        const page = await this.dataSource.findPendingByValidationPermission(
            idTrainer,
            pagination,
            order,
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
    async findValidationHistory(
        routineId: number,
        filters: IRoutineValidationHistoryFilters,
    ): Promise<IRoutineValidationHistoryPage> {
        const page = await this.dataSource.findValidationHistory(
            routineId,
            filters,
        );
        return {
            entries: page.entries.map(toRoutineValidationHistoryEntry),
            total: page.total,
        };
    }
    hasValidationAction(idRoutine: number, actorId: number): Promise<boolean> {
        return this.dataSource.hasValidationAction(idRoutine, actorId);
    }
    markModifiedRoutineAsPending(
        routineId: number,
        idActor: number,
    ): Promise<void> {
        return this.dataSource.markModifiedRoutineAsPending(routineId, idActor);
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
    async create(
        data: INewRoutineData,
        automatic: boolean = true,
    ): Promise<IRoutineSummary> {
        const record = await this.dataSource.create(data, automatic);
        return toRoutineSummary(record);
    }
    async update(
        routineId: number,
        data: IUpdateRoutineData,
    ): Promise<IRoutineSummary> {
        const record = await this.dataSource.update(routineId, data);
        return toRoutineSummary(record);
    }
    hasActiveAssignment(routineId: number): Promise<boolean> {
        return this.dataSource.hasActiveAssignment(routineId);
    }
    deactivateById(routineId: number): Promise<void> {
        return this.dataSource.deactivateById(routineId);
    }
    deleteById(routineId: number): Promise<void> {
        return this.dataSource.deleteById(routineId);
    }
    listRoutineIds(): Promise<readonly number[]> {
        return this.dataSource.findAllIds();
    }
    // El async y el await es necesario o lo que se devuelve es la promesa
}
