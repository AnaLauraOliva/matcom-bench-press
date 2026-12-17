import type { IRoutineComposition } from "../../../domain/entities/routines/routine-comparison.js";

// Qué contiene cada rutina: sus programas (con sus grupos musculares) y sus ejercicios
// Las rutinas que no existen simplemente no aparecen en el resultado
export interface IRoutineCompositionGateway {
    findByRoutineIds(
        routineIds: readonly number[],
    ): Promise<readonly IRoutineComposition[]>;
}
