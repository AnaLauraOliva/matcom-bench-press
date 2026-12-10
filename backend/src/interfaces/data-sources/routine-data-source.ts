import {
    IRoutineValidationResult,
    RoutineValidationOutcome,
} from "../../domain/entities/routine-validation-result.js";
import {
    INewRoutineData,
    IRoutineFilters,
} from "../../application/gateways/routine-gateway.js";
import { IProgramGenerationTarget } from "../../domain/entities/routine-generation.js";
import { IRoutineValidation } from "../../domain/entities/routine-summary.js";
import { IUserActor } from "../../domain/entities/user-actor.js";
import { RoutineAccessScope } from "../../domain/policies/routine-access-policy.js";

export interface IGenerationParametersRecord {
    readonly strength: number;
    readonly cardio: number;
    readonly flexibility: number;
    readonly exercisesNumber: number;
}

export interface IRoutineBaseRecord {
    readonly idRoutine: number;
    readonly name: string;
    readonly date: Date;
    readonly idCreator: number;
    readonly creatorName: string;
    readonly creatorSpecialty: string;
    readonly parameters: IGenerationParametersRecord;
    readonly programNames: string[];
    readonly assignedClientsCount: number;
    readonly validation: IRoutineValidation;
}

export interface IRoutineAccessRecord {
    readonly isAssigned: boolean;
    readonly hasGenerationPermission: boolean;
    readonly hasValidationPermission: boolean;
    readonly hasValidationPermissionInAllPrograms: boolean;
}

export interface IRoutineWithAccessRecord
    extends IRoutineBaseRecord, IRoutineAccessRecord {}
export interface IListRoutinesPagination {
    readonly page: number;
    readonly limit: number;
}

export interface IListRoutinesRecordPage {
    readonly routines: IRoutineBaseRecord[];
    readonly total: number;
}

export interface IPendingRoutineRecord {
    readonly idRoutine: number;
    readonly name: string;
    readonly date: Date;
    readonly idCreator: number;
    readonly creatorName: string;
    readonly idProgram: number;
    readonly programName: string;
}

export interface IListPendingRoutinesRecordPage {
    readonly routines: IPendingRoutineRecord[];
    readonly total: number;
}

export interface IRoutineValidationRecord {
    readonly idRoutine: number;
    readonly name: string;
    readonly validationDate: Date;
    readonly idValidator: number;
    readonly validatorName: string;
    readonly approved: boolean;
    readonly observations: string;
}

export interface IRegisterRoutineValidationRecordResult {
    readonly outcome: RoutineValidationOutcome;
    readonly routine: IRoutineValidationRecord | null;
}

export interface IRoutineDataSource {
    findByIdWithAccess(
        idRoutine: number,
        actor: IUserActor,
    ): Promise<IRoutineWithAccessRecord | null>;
    findManyByScope(
        scope: RoutineAccessScope,
        pagination: IListRoutinesPagination,
    ): Promise<IListRoutinesRecordPage>;
    findManyByProgram(
        programId: number,
        filters: IRoutineFilters,
        pagination: IListRoutinesPagination,
    ): Promise<IListRoutinesRecordPage>;
    findPendingByValidationPermission(
        idTrainer: number,
        pagination: IListRoutinesPagination,
    ): Promise<IListPendingRoutinesRecordPage>;
    registerRoutineValidation(
        idRoutine: number,
        idTrainer: number,
        approved: boolean,
        observations: string,
    ): Promise<IRegisterRoutineValidationRecordResult>;
    findProgramsForGeneration(
        trainerId: number,
        programIds: readonly number[],
    ): Promise<readonly IProgramGenerationTarget[]>;
    create(data: INewRoutineData): Promise<IRoutineBaseRecord>;
    deleteById(idRoutine: number): Promise<void>;
}
