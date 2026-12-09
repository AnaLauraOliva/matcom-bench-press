import { ITrainingProgram } from "./training-program.js";

// Grupo muscular (catálogo)
export interface IMuscleGroup {
    readonly groupId: number;
    readonly name: string;
}

// Programa de entrenamiento con los grupos musculares que cubre el ciclo
export interface ITrainingProgramDetail extends ITrainingProgram {
    readonly muscleGroups: IMuscleGroup[];
}

// Entrenador autorizado en un programa (generar y/o validar rutinas)
export interface IProgramTrainer {
    readonly trainerId: number;
    readonly name: string | null; // null si el usuario fue dado de baja (soft delete)
    readonly specialty: string;
    readonly isHeadTrainer: boolean;
    readonly canGenerate: boolean;
    readonly canValidate: boolean;
}

// Cliente inscrito en un programa
export interface IProgramClient {
    readonly clientId: number;
    readonly name: string | null;
    readonly age: number;
    readonly locationName: string;
    readonly enrollmentState: string;
    readonly registrationDate: Date;
}
