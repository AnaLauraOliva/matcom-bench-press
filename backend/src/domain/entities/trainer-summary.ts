// Permisos de un entrenador sobre un programa concreto
export interface ITrainerProgramPermission {
    readonly canGenerate: boolean;
    readonly canValidate: boolean;
}

// Entrenador (o jefe de sala) tal como se lista
export interface ITrainerSummary {
    readonly trainerId: number;
    readonly name: string;
    readonly email: string;
    readonly phone: string | null;
    readonly specialty: string;
    readonly isHeadTrainer: boolean;
    readonly active: boolean;
    readonly registerDate: Date;
    // Cantidad de programas en los que puede generar o validar
    readonly programsCount: number;
    // Permisos sobre el programa filtrado; null si no se filtró por programa
    readonly programPermissions: ITrainerProgramPermission | null;
}

// Programa en el que un entrenador tiene algún permiso
export interface ITrainerProgram {
    readonly programId: number;
    readonly name: string;
    readonly objective: string;
    readonly active: boolean;
    readonly permissions: ITrainerProgramPermission;
}
