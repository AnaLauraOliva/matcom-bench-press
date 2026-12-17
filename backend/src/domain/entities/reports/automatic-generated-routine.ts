import { IGenerationParameters } from "../routines/routine-summary.js";

export type RoutineSortOrder = "asc" | "desc";

// El programa de entrenamiento cuyas rutinas se consultan
export interface IProgramInfo {
    readonly id: number;
    readonly name: string;
}

export interface ICreatorInfo {
    readonly id: number;
    readonly name: string;
}

// Información necesaria de la rutina
export interface IAutomaticGeneratedRoutineItem {
    readonly routineId: number;
    readonly routineName: string;
    readonly creator: ICreatorInfo;
    readonly date: Date;
    readonly parameters: IGenerationParameters;
}

// Cuántas rutinas generadas por cada entrenador hubo en un día
export interface IGeneratedRoutineDailyCount {
    readonly date: Date;
    readonly creator: ICreatorInfo;
    readonly count: number;
}

// Datos listos para graficar
export interface IGenerationSummary {
    readonly total: number;
    readonly creatorsSummary: Record<number, number>;
    readonly byMonth: readonly {
        readonly month: string;
        readonly creatorsSummary: Record<number, number>;
    }[];
}
