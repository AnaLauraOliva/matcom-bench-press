// Rutina que espera la validación de un jefe de sala.

export interface IPendingRoutineProgram {
    readonly id: number;
    readonly name: string;
}

export interface IPendingRoutineCreator {
    readonly id: number;
    readonly name: string;
}

export interface IPendingRoutine {
    readonly id: number;
    readonly name: string;
    readonly program: IPendingRoutineProgram;
    readonly creator: IPendingRoutineCreator;
    readonly date: Date;
}
