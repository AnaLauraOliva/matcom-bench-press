import type {
    CorrelationStrength,
    IProgramIntensityPerformance,
} from "../../../domain/entities/reports/intensity-performance.js";

export interface IIntensityPerformanceResponse {
    // Detalle por programa: tabla por intensidad y puntos para la dispersión
    readonly programs: readonly IProgramIntensityPerformance[];
    // Una fila por programa, para la tabla y la gráfica comparativa
    readonly comparison: readonly {
        readonly programId: number;
        readonly programName: string;
        readonly coefficient: number | null;
        readonly strength: CorrelationStrength | null;
        readonly clients: number;
        readonly sessions: number;
    }[];
}

export function toIntensityPerformanceResponse(
    programs: readonly IProgramIntensityPerformance[],
): IIntensityPerformanceResponse {
    return {
        programs,
        comparison: programs.map((program) => ({
            programId: program.programId,
            programName: program.programName,
            coefficient: program.correlation.coefficient,
            strength: program.correlation.strength,
            clients: program.clients,
            sessions: program.sessions,
        })),
    };
}
