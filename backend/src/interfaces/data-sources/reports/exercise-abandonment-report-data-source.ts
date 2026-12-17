import type { SessionAccessScope } from "../../../domain/policies/sessions/session-policy.js";

export interface IAbandonmentProgramRecord {
    readonly idProgram: number;
    readonly name: string;
}

export interface IAbandonmentCreatorRecord {
    readonly idTrainer: number;
    readonly name: string;
}

// Relación cliente-ejercicio tal como sale de la base de datos.
export interface IExerciseAbandonmentPairRecord {
    readonly idClient: number;
    readonly lastPerformedDate: Date | null;
}

export interface IExerciseAbandonmentRecord {
    readonly idExercise: number;
    readonly name: string;
    readonly creator: IAbandonmentCreatorRecord;
    readonly programs: readonly IAbandonmentProgramRecord[];
    readonly pairs: readonly IExerciseAbandonmentPairRecord[];
}

export interface IExerciseAbandonmentReportQuery {
    readonly programId?: number;
}

export interface IExerciseAbandonmentReportDataSource {
    // Solo devuelve ejercicios con al menos una rutina asignada Activa en el
    // alcance del actor (y, si se indica, del programa).
    findExercises(
        scope: SessionAccessScope,
        query: IExerciseAbandonmentReportQuery,
    ): Promise<readonly IExerciseAbandonmentRecord[]>;
}
