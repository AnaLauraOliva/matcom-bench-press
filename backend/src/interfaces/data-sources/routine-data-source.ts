import { IRoutineFilters } from "../../application/gateways/routine-gateway.js";
import { AcceptRoutineOutcome } from "../../domain/entities/accepted-routine.js";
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

export interface IAcceptedRoutineRecord {
    readonly idRoutine: number;
    readonly name: string;
    readonly validationDate: Date;
    readonly idValidator: number;
    readonly validatorName: string;
}

export interface IAcceptRoutineRecordResult {
    readonly outcome: AcceptRoutineOutcome;
    readonly routine: IAcceptedRoutineRecord | null;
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
    acceptRoutine(
        idRoutine: number,
        idTrainer: number,
    ): Promise<IAcceptRoutineRecordResult>;
}
