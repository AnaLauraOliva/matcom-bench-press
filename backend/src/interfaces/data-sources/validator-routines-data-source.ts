// Un jefe de sala tal como lo entrega el almacenamiento
export interface IValidatorRecord {
    readonly idValidator: number;
    readonly name: string | null;
}

// Un evento de validación con los datos de su rutina
export interface IValidatedRoutineRecord {
    readonly idValidation: number;
    readonly idRoutine: number;
    readonly routineName: string;
    readonly programs: readonly { readonly idProgram: number; readonly name: string }[];
    readonly state: string;
    readonly date: Date;
    readonly observations: string;
}

export interface IValidationDailyCountRecord {
    readonly date: Date;
    readonly state: string;
    readonly count: number;
}

export interface IValidatedRoutineQuery {
    readonly state?: string;
    readonly dateFrom?: Date;
    readonly dateTo?: Date;
}

export interface IValidatedRoutinePageQuery extends IValidatedRoutineQuery {
    readonly sortBy?: "validationId" | "routineName" | "programs" | "state" | "date" | "observations" | undefined;
    readonly sortOrder: "asc" | "desc";
    readonly skip: number;
    readonly take: number;
}

export interface IValidatorRoutinesDataSource {
    findValidator(idValidator: number): Promise<IValidatorRecord | null>;
    findPage(
        idValidator: number,
        query: IValidatedRoutinePageQuery,
    ): Promise<{
        readonly rows: readonly IValidatedRoutineRecord[];
        readonly total: number;
    }>;
    countByDayAndState(
        idValidator: number,
        query: IValidatedRoutineQuery,
    ): Promise<readonly IValidationDailyCountRecord[]>;
}
