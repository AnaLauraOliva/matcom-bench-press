/**
 * Pruebas unitarias del ordenamiento de los reportes agregados.
 *
 * Cada reporte expone un par `sortBy`/`sortOrder` por tabla visible. Los
 * resúmenes y los puntos de gráficas no se ordenan. En los rankings primero se
 * selecciona el top por su métrica y después se ordena la selección; `rank`
 * refleja la posición visual.
 *
 * No requieren base de datos ni backend en marcha.
 *
 * Ejecutar: npm run test:report-sorting:unit
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type {
    IExerciseAbandonmentData,
} from "../src/domain/entities/reports/exercise-abandonment-report.js";
import type {
    IAdjustedClient,
    ILocationSession,
} from "../src/domain/entities/reports/adjustment-performance.js";
import type {
    IPerformanceProgram,
    IPerformanceSession,
} from "../src/domain/entities/reports/intensity-performance.js";
import type {
    IExerciseUsage,
    IProgramExerciseUsage,
} from "../src/domain/entities/reports/program-exercise-usage.js";
import type { IProgressSession } from "../src/domain/entities/reports/progress-report.js";
import { AdjustmentPerformanceAnalyzer } from "../src/domain/services/reports/adjustment-performance-analyzer.js";
import { buildExerciseAbandonmentReport } from "../src/domain/services/reports/exercise-abandonment-builder.js";
import { ExerciseUsageAnalyzer } from "../src/domain/services/reports/exercise-usage-analyzer.js";
import { IntensityPerformanceAnalyzer } from "../src/domain/services/reports/intensity-performance-analyzer.js";
import { buildProgressReport } from "../src/domain/services/reports/progress-report-builder.js";

function session(overrides: Partial<IProgressSession> = {}): IProgressSession {
    return {
        sessionId: 1,
        clientId: 9,
        clientName: "Cliente A",
        routineId: 1,
        routineName: "Rutina A",
        programs: [{ id: 1, name: "Programa A" }],
        date: new Date("2026-10-15T00:00:00.000Z"),
        durationMinutes: 60,
        completionRate: 50,
        executedExercises: 4,
        completedExercises: 2,
        totalRoutineExercises: 5,
        ...overrides,
    };
}

describe("Ordenamiento del reporte de progreso", () => {
    const sessions: IProgressSession[] = [
        session({
            sessionId: 1,
            date: new Date("2026-10-01T00:00:00.000Z"),
            clientId: 9,
            clientName: "Cliente A",
            routineId: 1,
            routineName: "Rutina A",
            programs: [{ id: 1, name: "Programa A" }],
            completionRate: 40,
        }),
        session({
            sessionId: 2,
            date: new Date("2026-10-05T00:00:00.000Z"),
            clientId: 10,
            clientName: "Cliente B",
            routineId: 2,
            routineName: "Rutina B",
            programs: [{ id: 2, name: "Programa B" }],
            completionRate: 100,
        }),
        session({
            sessionId: 3,
            date: new Date("2026-11-10T00:00:00.000Z"),
            clientId: 9,
            clientName: "Cliente A",
            routineId: 2,
            routineName: "Rutina B",
            programs: [{ id: 2, name: "Programa B" }],
            completionRate: 80,
        }),
    ];
    const programs = [
        { id: 1, name: "Programa A" },
        { id: 2, name: "Programa B" },
    ];

    test("ordena cada tabla por su propio campo", () => {
        const report = buildProgressReport(sessions, null, 10, programs, undefined, {
            programSortBy: "averageCompletionRate",
            programSortOrder: "desc",
            routineSortBy: "routineName",
            routineSortOrder: "asc",
            clientSortBy: "sessions",
            clientSortOrder: "desc",
            monthSortBy: "month",
            monthSortOrder: "desc",
        });

        assert.deepEqual(
            report.byProgram.map((point) => point.programName),
            ["Programa B", "Programa A"],
        );
        assert.deepEqual(
            report.byRoutine.map((point) => point.routineName),
            ["Rutina A", "Rutina B"],
        );
        assert.deepEqual(
            report.byClient.map((point) => point.clientName),
            ["Cliente A", "Cliente B"],
        );
        assert.deepEqual(
            report.byMonth.map((point) => point.month),
            ["2026-11", "2026-10"],
        );
    });

    test("selecciona las sesiones recientes y luego las ordena", () => {
        const report = buildProgressReport(sessions, null, 2, programs, undefined, {
            sessionSortBy: "completionRate",
            sessionSortOrder: "asc",
        });

        // Las dos más recientes son la 3 y la 2; se muestran de menor a mayor tasa.
        assert.deepEqual(
            report.recentSessions.map((item) => item.sessionId),
            [3, 2],
        );
    });

    test("sin parámetros conserva el orden por defecto", () => {
        const report = buildProgressReport(sessions, null, 10, programs);

        assert.deepEqual(
            report.byRoutine.map((point) => point.routineName),
            ["Rutina B", "Rutina A"],
        );
        assert.deepEqual(
            report.byClient.map((point) => point.clientName),
            ["Cliente A", "Cliente B"],
        );
        assert.deepEqual(
            report.recentSessions.map((item) => item.sessionId),
            [3, 2, 1],
        );
    });
});

describe("Ordenamiento del reporte de abandono", () => {
    const creator = { id: 6, name: "Entrenador" };
    const program = { id: 1, name: "Programa A" };
    function exercise(
        exerciseId: number,
        name: string,
        pairs: readonly { clientId: number; lastPerformedDate: Date | null }[],
    ): IExerciseAbandonmentData {
        return { exerciseId, name, creator, programs: [program], pairs };
    }

    const data = [
        // 1 de 2 clientes abandonó: 50 %.
        exercise(1, "Alfa", [
            { clientId: 1, lastPerformedDate: new Date("2026-10-01T00:00:00.000Z") },
            { clientId: 2, lastPerformedDate: new Date("2026-12-01T00:00:00.000Z") },
        ]),
        // 1 de 1 abandonó: 100 %.
        exercise(2, "Beta", [
            { clientId: 3, lastPerformedDate: new Date("2026-09-01T00:00:00.000Z") },
        ]),
        // 0 de 1 abandonó: 0 %.
        exercise(3, "Gamma", [
            { clientId: 4, lastPerformedDate: new Date("2026-12-05T00:00:00.000Z") },
        ]),
    ];
    const referenceDate = new Date("2026-12-13T00:00:00.000Z");

    test("elige el top por tasa y después ordena la selección", () => {
        const report = buildExerciseAbandonmentReport(data, referenceDate, 2, {
            sort: { sortBy: "name", sortOrder: "asc" },
        });

        // El top sigue siendo Beta y Alfa; Gamma queda fuera aunque su nombre
        // sea mayor que ambos.
        assert.deepEqual(
            report.exercises.map((row) => [row.rank, row.name]),
            [
                [1, "Alfa"],
                [2, "Beta"],
            ],
        );
        // El resumen se calcula sobre todo el conjunto, no sobre el top.
        assert.equal(report.summary.exercisesAnalyzed, 3);
    });

    test("sin orden explícito mantiene el ranking por tasa", () => {
        const report = buildExerciseAbandonmentReport(data, referenceDate, 10);

        assert.deepEqual(
            report.exercises.map((row) => [row.rank, row.name]),
            [
                [1, "Beta"],
                [2, "Alfa"],
                [3, "Gamma"],
            ],
        );
    });
});

describe("Ordenamiento del análisis de intensidad", () => {
    const analyzer = new IntensityPerformanceAnalyzer();
    const programs: IPerformanceProgram[] = [
        { id: 1, name: "Zeta" },
        { id: 2, name: "Alfa" },
    ];
    const sessions: IPerformanceSession[] = [
        {
            clientId: 1,
            clientName: "Cliente A",
            programIds: [1],
            exercises: [
                { intensity: "BAJA", completed: true },
                { intensity: "BAJA", completed: true },
                { intensity: "MEDIA", completed: false },
                { intensity: "ALTA", completed: true },
            ],
        },
        {
            clientId: 2,
            clientName: "Cliente B",
            programIds: [2],
            exercises: [{ intensity: "MEDIA", completed: true }],
        },
    ];

    test("ordena la comparación y las filas por intensidad", () => {
        const result = analyzer.analyze(programs, sessions, {
            comparisonSortBy: "programId",
            comparisonSortOrder: "desc",
            intensitySortBy: "averagePerformance",
            intensitySortOrder: "desc",
        });

        assert.deepEqual(
            result.map((program) => program.programId),
            [2, 1],
        );
        assert.deepEqual(
            result[1]!.byIntensity.map((row) => row.intensity),
            ["BAJA", "ALTA", "MEDIA"],
        );
    });

    test("sin parámetros conserva el orden de programas e intensidades", () => {
        const result = analyzer.analyze(programs, sessions);

        assert.deepEqual(
            result.map((program) => program.programId),
            [1, 2],
        );
        assert.deepEqual(
            result[0]!.byIntensity.map((row) => row.intensity),
            ["BAJA", "MEDIA", "ALTA"],
        );
    });
});

describe("Ordenamiento del desempeño con ajustes", () => {
    const analyzer = new AdjustmentPerformanceAnalyzer();
    const clients: IAdjustedClient[] = [
        {
            clientId: 1,
            clientName: "Cliente A",
            locationId: 1,
            locationName: "Sede Centro",
            programId: 1,
            programName: "Programa A",
            adjustmentRequests: 1,
        },
        {
            clientId: 2,
            clientName: "Cliente B",
            locationId: 1,
            locationName: "Sede Centro",
            programId: 1,
            programName: "Programa A",
            adjustmentRequests: 2,
        },
        {
            clientId: 3,
            clientName: "Cliente C",
            locationId: 2,
            locationName: "Sede Norte",
            programId: 2,
            programName: "Programa B",
            adjustmentRequests: 1,
        },
    ];
    const sessions: ILocationSession[] = [
        { clientId: 1, locationId: 1, programId: 1, completionRate: 50 },
        { clientId: 2, locationId: 1, programId: 1, completionRate: 100 },
        { clientId: 3, locationId: 2, programId: 2, completionRate: 80 },
    ];

    test("ordena la tabla de clientes y la agrupada por sede", () => {
        const report = analyzer.analyze(clients, sessions, {
            sortBy: "difference",
            sortOrder: "asc",
            locationProgramSortBy: "adjustedAverage",
            locationProgramSortOrder: "desc",
        });

        assert.deepEqual(
            report.rows.map((row) => row.clientName),
            ["Cliente A", "Cliente C", "Cliente B"],
        );
        assert.deepEqual(
            report.byLocationProgram.map((group) => group.locationName),
            ["Sede Norte", "Sede Centro"],
        );
    });

    test("sin parámetros conserva el orden recibido", () => {
        const report = analyzer.analyze(clients, sessions);

        assert.deepEqual(
            report.rows.map((row) => row.clientName),
            ["Cliente A", "Cliente B", "Cliente C"],
        );
        assert.deepEqual(
            report.byLocationProgram.map((group) => group.locationName),
            ["Sede Centro", "Sede Norte"],
        );
    });
});

describe("Ordenamiento del top de ejercicios", () => {
    const analyzer = new ExerciseUsageAnalyzer();
    const group = (id: number, name: string) => ({ id, name });
    const usage = (
        exerciseId: number,
        name: string,
        intensity: "BAJA" | "MEDIA" | "ALTA",
        routinesCount: number,
        muscleGroups: readonly { id: number; name: string }[],
    ): IExerciseUsage => ({
        exerciseId,
        name,
        intensity,
        routinesCount,
        muscleGroups,
    });
    const data: IProgramExerciseUsage = {
        totalFinalRoutines: 4,
        usages: [
            usage(1, "Alfa", "ALTA", 4, [group(1, "Pecho")]),
            usage(2, "Beta", "MEDIA", 3, [group(1, "Pecho"), group(2, "Espalda")]),
            usage(3, "Gamma", "BAJA", 1, [group(2, "Espalda")]),
            usage(4, "Delta", "ALTA", 2, [group(1, "Pecho")]),
        ],
    };
    const filters = { limit: 2 } as const;

    test("elige el top general y ordena la selección sin cambiar el ranking real", () => {
        const analysis = analyzer.analyze(data, filters, {
            sortBy: "name",
            sortOrder: "desc",
        });

        // El top por uso es Alfa y Beta; Delta queda fuera.
        assert.deepEqual(
            analysis.exercises.map((item) => [item.rank, item.name]),
            [
                [1, "Beta"],
                [2, "Alfa"],
            ],
        );
    });

    test("ordena los ejercicios internos y las tablas de agrupación", () => {
        const analysis = analyzer.analyze(data, filters, {
            exerciseSortBy: "name",
            exerciseSortOrder: "asc",
            intensitySortBy: "totalUses",
            intensitySortOrder: "desc",
            muscleGroupSortBy: "name",
            muscleGroupSortOrder: "asc",
        });

        const alta = analysis.byIntensity.find(
            (row) => row.intensity === "ALTA",
        );
        assert.deepEqual(
            alta?.exercises.map((item) => item.name),
            ["Alfa", "Delta"],
        );
        assert.deepEqual(
            analysis.byIntensity.map((row) => row.intensity),
            ["ALTA", "MEDIA", "BAJA"],
        );
        assert.deepEqual(
            analysis.byMuscleGroup.map((row) => row.name),
            ["Espalda", "Pecho"],
        );
        // El resumen conserva su orden natural.
        assert.deepEqual(
            analysis.summary.usageByMuscleGroup.map((row) => row.name),
            ["Pecho", "Espalda"],
        );
    });

    test("sin parámetros conserva el ranking y las agrupaciones por defecto", () => {
        const analysis = analyzer.analyze(data, filters);

        assert.deepEqual(
            analysis.exercises.map((item) => [item.rank, item.name]),
            [
                [1, "Alfa"],
                [2, "Beta"],
            ],
        );
        assert.deepEqual(
            analysis.byIntensity.map((row) => row.intensity),
            ["BAJA", "MEDIA", "ALTA"],
        );
        assert.deepEqual(
            analysis.byMuscleGroup.map((row) => row.name),
            ["Pecho", "Espalda"],
        );
    });
});
