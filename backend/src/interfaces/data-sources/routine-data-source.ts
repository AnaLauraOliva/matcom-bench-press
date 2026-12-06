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
    readonly parameters: IGenerationParametersRecord;
    readonly programNames: string[];
    readonly assignedClientsCount: number;
}

export interface IRoutineAccessRecord {
    readonly isAssigned: boolean;
    readonly hasGenerationPermission: boolean;
    readonly hasValidationPermission: boolean;
}

export interface IRoutineWithAccessRecord
    extends IRoutineBaseRecord, IRoutineAccessRecord {}
// Descomentar si se agrega paginación
/*export interface IListRoutinesPagination {
    readonly page: number;
    readonly limit: number
}*/

export interface IListRoutinesRecordPage {
    readonly routines: IRoutineBaseRecord[];
    //readonly total: number;
}

export interface IRoutineDataSource {
    findByIdWithAccess(
        idRoutine: number,
        actor: IUserActor,
    ): Promise<IRoutineWithAccessRecord | null>;
    findManyByScope(
        scope: RoutineAccessScope,
        //pagination: IListRoutinePagination
    ): Promise<IListRoutinesRecordPage>;
}
