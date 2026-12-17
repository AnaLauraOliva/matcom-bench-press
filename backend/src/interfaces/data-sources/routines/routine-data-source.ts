import {
    IRoutineValidationResult,
    RoutineValidationOutcome,
} from "../../../domain/entities/validation/routine-validation-result.js";
import {
    INewRoutineData,
    IPendingRoutineSort,
    IRoutineFilters,
    IRoutineValidationHistoryFilters,
    IUpdateRoutineData,
    RoutineSortField,
} from "../../../application/gateways/routines/routine-gateway.js";
import { IProgramGenerationTarget } from "../../../domain/entities/routines/routine-generation.js";
import type { AssignmentState } from "../../../domain/entities/assignments/assignment-state.js";
import { IRoutineValidation } from "../../../domain/entities/routines/routine-summary.js";
import { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { RoutineAccessScope } from "../../../domain/policies/routines/routine-access-policy.js";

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
    readonly automaticGeneration: boolean;
    readonly isDeleted: boolean;
    readonly validation: IRoutineValidation;
    // Solo está presente cuando el actor es el cliente al que se asignó la
    // rutina; indica si la asignación está activa, inactiva o completada.
    readonly assignmentState?: AssignmentState;
}

export interface IRoutineAccessRecord {
    readonly isAssigned: boolean;
    readonly hasGenerationPermission: boolean;
    readonly hasValidationPermission: boolean;
    readonly hasValidationPermissionInAllPrograms: boolean;
}

export interface IRoutineWithAccessRecord
    extends IRoutineBaseRecord, IRoutineAccessRecord {}

// Estado completo que necesita la edición manual para poder restaurar la
// rutina si falla la escritura en MongoDB.
export interface IRoutineEditRecord extends IRoutineBaseRecord {
    readonly programIds: readonly number[];
    readonly exerciseIds: readonly number[];
}
export interface IListRoutinesPagination {
    readonly page: number;
    readonly limit: number;
    readonly sortBy?: RoutineSortField | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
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

export interface IRoutineValidationHistoryRecord {
    readonly idValidation: number;
    readonly idRoutine: number;
    readonly state: string;
    readonly date: Date;
    readonly idActor: number;
    readonly actorName: string;
    readonly observations: string;
}

export interface IRoutineValidationHistoryRecordPage {
    readonly entries: readonly IRoutineValidationHistoryRecord[];
    readonly total: number;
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
        order?: IPendingRoutineSort,
    ): Promise<IListPendingRoutinesRecordPage>;
    registerRoutineValidation(
        idRoutine: number,
        idTrainer: number,
        approved: boolean,
        observations: string,
    ): Promise<IRegisterRoutineValidationRecordResult>;
    findValidationHistory(
        idRoutine: number,
        filters: IRoutineValidationHistoryFilters,
    ): Promise<IRoutineValidationHistoryRecordPage>;
    hasValidationAction(idRoutine: number, actorId: number): Promise<boolean>;
    markModifiedRoutineAsPending(
        idRoutine: number,
        idActor: number,
    ): Promise<void>;
    findProgramsForGeneration(
        trainerId: number,
        programIds: readonly number[],
    ): Promise<readonly IProgramGenerationTarget[]>;
    findByIdForEdit(idRoutine: number): Promise<IRoutineEditRecord | null>;
    create(data: INewRoutineData, automatic: boolean): Promise<IRoutineBaseRecord>;
    update(
        idRoutine: number,
        data: IUpdateRoutineData,
    ): Promise<IRoutineBaseRecord>;
    hasActiveAssignment(idRoutine: number): Promise<boolean>;
    // Marca la rutina como inactiva sin borrar sus datos históricos. Las
    // asignaciones activas pasan a Inactivo y se descartan las solicitudes
    // pendientes de asignación.
    deactivateById(idRoutine: number): Promise<void>;
    deleteById(idRoutine: number): Promise<void>;
    // Identificadores de todas las rutinas. Se usa para detectar estructuras
    // huérfanas en MongoDB comparándolos con los documentos almacenados.
    findAllIds(): Promise<number[]>;
}
