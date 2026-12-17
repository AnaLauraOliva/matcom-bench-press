import type { IProgramExerciseUsage } from "../../../domain/entities/reports/program-exercise-usage.js";

export interface IProgramExerciseUsageGateway {
    // Todos los ejercicios usados en las rutinas FINALES (aprobadas) del programa
    findByProgram(programId: number): Promise<IProgramExerciseUsage>;
}
