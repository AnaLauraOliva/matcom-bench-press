/**
 * Pruebas unitarias del reporte de abandono de ejercicios (RF-28).
 * No requieren base de datos ni backend en marcha.
 *
 * Ejecutar:
 *   npm run test:exercise-abandonment:unit
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { ApplicationError } from "../src/application/errors/shared/application-errors.js";
import type {
    IGetExerciseAbandonmentReportOutputBoundary,
    IGetExerciseAbandonmentReportResponse,
} from "../src/application/use-cases/reports/get-exercise-abandonment-report/get-exercise-abandonment-report-boundaries.js";
import { GetExerciseAbandonmentReportInteractor } from "../src/application/use-cases/reports/get-exercise-abandonment-report/get-exercise-abandonment-report-interactor.js";
import type { IExerciseAbandonmentReportGateway } from "../src/application/gateways/reports/exercise-abandonment-report-gateway.js";
import type {
    IExerciseAbandonmentData,
    IExerciseAbandonmentReport,
} from "../src/domain/entities/reports/exercise-abandonment-report.js";
import type { IUserActor } from "../src/domain/entities/users/user-actor.js";
import { ExerciseAbandonmentReportPolicy } from "../src/domain/policies/reports/exercise-abandonment-report-policy.js";
import {
    buildExerciseAbandonmentReport,
    monthsBefore,
    startOfUtcDay,
} from "../src/domain/services/reports/exercise-abandonment-builder.js";

const creator = { id: 6, name: "Kakashi Hatake" };
const program = { id: 1, name: "Hipertrofia inicial" };

function exercise(
    exerciseId: number,
    name: string,
    pairs: readonly {
        clientId: number;
        lastPerformedDate: Date | null;
    }[],
): IExerciseAbandonmentData {
    return { exerciseId, name, creator, programs: [program], pairs };
}

describe("monthsBefore", () => {
    test("resta un mes conservando el día", () => {
        assert.equal(
            monthsBefore(new Date("2026-12-13T00:00:00.000Z"), 1).toISOString(),
            "2026-11-13T00:00:00.000Z",
        );
    });

    test("ajusta al último día del mes destino", () => {
        assert.equal(
            monthsBefore(new Date("2026-03-31T00:00:00.000Z"), 1).toISOString(),
            "2026-02-28T00:00:00.000Z",
        );
        assert.equal(
            monthsBefore(new Date("2024-03-31T00:00:00.000Z"), 1).toISOString(),
            "2024-02-29T00:00:00.000Z",
        );
    });

    test("cruza el año", () => {
        assert.equal(
            monthsBefore(new Date("2026-01-15T00:00:00.000Z"), 1).toISOString(),
            "2025-12-15T00:00:00.000Z",
        );
    });
});

describe("startOfUtcDay", () => {
    test("descarta la hora", () => {
        assert.equal(
            startOfUtcDay(new Date("2026-12-13T23:59:59.999Z")).toISOString(),
            "2026-12-13T00:00:00.000Z",
        );
    });
});

describe("buildExerciseAbandonmentReport", () => {
    const referenceDate = new Date("2026-12-13T10:30:00.000Z");
    const cutoffDate = new Date("2026-12-13T00:00:00.000Z");

    test("calcula la tasa por cliente y expone el periodo", () => {
        const report = buildExerciseAbandonmentReport(
            [
                exercise(1, "Sentadilla", [
                    {
                        clientId: 9,
                        lastPerformedDate: new Date("2026-10-01T00:00:00.000Z"),
                    },
                    {
                        clientId: 10,
                        lastPerformedDate: new Date("2026-11-20T00:00:00.000Z"),
                    },
                    { clientId: 11, lastPerformedDate: null },
                ]),
            ],
            referenceDate,
            10,
        );

        assert.deepEqual(report.period, { months: 1, cutoffDate });
        assert.equal(report.exercises.length, 1);
        const row = report.exercises[0];
        assert.ok(row);
        assert.equal(row.rank, 1);
        assert.equal(row.assignedClients, 3);
        // El cliente 11 nunca lo hizo: cuenta como asignado, no como abandono.
        assert.equal(row.abandonedClients, 1);
        assert.equal(row.abandonmentRate, 33.3);
        assert.deepEqual(report.summary, {
            exercisesAnalyzed: 1,
            assignments: 3,
            abandonedAssignments: 1,
            abandonmentRate: 33.3,
        });
    });

    test("no considera abandonado si nunca se ejecutó", () => {
        const report = buildExerciseAbandonmentReport(
            [
                exercise(1, "Burpee", [
                    { clientId: 9, lastPerformedDate: null },
                    { clientId: 10, lastPerformedDate: null },
                ]),
            ],
            referenceDate,
            10,
        );

        assert.equal(report.exercises[0]?.assignedClients, 2);
        assert.equal(report.exercises[0]?.abandonedClients, 0);
        assert.equal(report.exercises[0]?.abandonmentRate, 0);
        assert.equal(report.summary.abandonedAssignments, 0);
    });

    test("una ejecución el mismo día de la fecha de corte no cuenta como abandono", () => {
        const report = buildExerciseAbandonmentReport(
            [
                exercise(1, "Plancha", [
                    { clientId: 9, lastPerformedDate: cutoffDate },
                ]),
            ],
            referenceDate,
            10,
        );

        assert.equal(report.exercises[0]?.abandonedClients, 0);
        assert.equal(report.exercises[0]?.abandonmentRate, 0);
    });

    test("deduplica al cliente y conserva su última ejecución", () => {
        const report = buildExerciseAbandonmentReport(
            [
                exercise(1, "Remo", [
                    {
                        clientId: 9,
                        lastPerformedDate: new Date("2026-09-01T00:00:00.000Z"),
                    },
                    {
                        clientId: 9,
                        lastPerformedDate: new Date("2026-12-01T00:00:00.000Z"),
                    },
                ]),
            ],
            referenceDate,
            10,
        );

        assert.equal(report.exercises[0]?.assignedClients, 1);
        assert.equal(report.exercises[0]?.abandonedClients, 0);
    });

    test("ordena por tasa, desempata por abandonados y recorta con limit", () => {
        const longAgo = new Date("2026-09-01T00:00:00.000Z");
        const recent = new Date("2026-12-01T00:00:00.000Z");
        const report = buildExerciseAbandonmentReport(
            [
                exercise(1, "A", [
                    { clientId: 1, lastPerformedDate: longAgo },
                    { clientId: 2, lastPerformedDate: recent },
                    { clientId: 3, lastPerformedDate: recent },
                ]),
                exercise(2, "B", [
                    { clientId: 1, lastPerformedDate: longAgo },
                    { clientId: 2, lastPerformedDate: longAgo },
                    { clientId: 3, lastPerformedDate: longAgo },
                ]),
                exercise(3, "C", [
                    { clientId: 1, lastPerformedDate: longAgo },
                    { clientId: 2, lastPerformedDate: longAgo },
                    { clientId: 3, lastPerformedDate: recent },
                ]),
            ],
            referenceDate,
            2,
        );

        assert.deepEqual(
            report.exercises.map((row) => row.exerciseId),
            [2, 3],
        );
        assert.deepEqual(
            report.exercises.map((row) => row.rank),
            [1, 2],
        );
        // El resumen se calcula sobre todo el conjunto, no solo sobre el top.
        assert.equal(report.summary.exercisesAnalyzed, 3);
        assert.equal(report.summary.assignments, 9);
        assert.equal(report.summary.abandonedAssignments, 6);
        assert.equal(report.summary.abandonmentRate, 66.7);
    });

    test("excluye ejercicios sin clientes asignados", () => {
        const report = buildExerciseAbandonmentReport(
            [exercise(1, "Sin asignar", [])],
            referenceDate,
            10,
        );

        assert.deepEqual(report.exercises, []);
        assert.deepEqual(report.summary, {
            exercisesAnalyzed: 0,
            assignments: 0,
            abandonedAssignments: 0,
            abandonmentRate: 0,
        });
    });
});

class RecordingOutput implements IGetExerciseAbandonmentReportOutputBoundary {
    response: IGetExerciseAbandonmentReportResponse | undefined;
    failure: ApplicationError | undefined;

    presentSuccess(response: IGetExerciseAbandonmentReportResponse): void {
        this.response = response;
    }

    presentFailure(error: ApplicationError): void {
        this.failure = error;
    }
}

function gateway(
    data: readonly IExerciseAbandonmentData[],
): IExerciseAbandonmentReportGateway & {
    lastScope: unknown;
    lastFilters: unknown;
} {
    return {
        lastScope: undefined,
        lastFilters: undefined,
        async findExercises(scope, filters) {
            this.lastScope = scope;
            this.lastFilters = filters;
            return data;
        },
    };
}

const admin: IUserActor = { idUser: 1, role: "ADMIN" };
const trainer: IUserActor = { idUser: 7, role: "TRAINER" };
const client: IUserActor = { idUser: 9, role: "CLIENT" };

describe("GetExerciseAbandonmentReportInteractor", () => {
    test("el CLIENT consulta solo su top de ejercicios abandonados, máximo 10", async () => {
        const longAgo = new Date("2026-09-01T00:00:00.000Z");
        const abandoned = Array.from({ length: 12 }, (_, index) =>
            exercise(100 + index, `Abandonado ${index}`, [
                { clientId: 9, lastPerformedDate: longAgo },
            ]),
        );
        const active = exercise(200, "Activo", [
            {
                clientId: 9,
                lastPerformedDate: new Date("2026-12-10T00:00:00.000Z"),
            },
        ]);
        const never = exercise(300, "Nunca hecho", [
            { clientId: 9, lastPerformedDate: null },
        ]);
        const report = gateway([...abandoned, active, never]);
        const output = new RecordingOutput();
        const interactor = new GetExerciseAbandonmentReportInteractor(
            report,
            new ExerciseAbandonmentReportPolicy(),
            () => new Date("2026-12-13T00:00:00.000Z"),
        );

        await interactor.execute({ actor: client, limit: 50 }, output);

        assert.deepEqual(report.lastScope, { kind: "client", idClient: 9 });
        assert.equal(output.response?.exercises.length, 10);
        assert.ok(
            output.response?.exercises.every(
                (row) => row.abandonmentRate === 100,
            ),
        );
        assert.equal(
            output.response?.exercises.some((row) => row.exerciseId === 200),
            false,
        );
        assert.equal(
            output.response?.exercises.some((row) => row.exerciseId === 300),
            false,
        );
        // El resumen cuenta todos sus abandonados, no solo el top devuelto.
        assert.equal(output.response?.summary.exercisesAnalyzed, 12);
        assert.equal(output.response?.summary.abandonedAssignments, 12);
    });

    test("respeta un limit menor al tope del CLIENT", async () => {
        const longAgo = new Date("2026-09-01T00:00:00.000Z");
        const report = gateway(
            Array.from({ length: 5 }, (_, index) =>
                exercise(1 + index, `Ejercicio ${index}`, [
                    { clientId: 9, lastPerformedDate: longAgo },
                ]),
            ),
        );
        const output = new RecordingOutput();
        const interactor = new GetExerciseAbandonmentReportInteractor(
            report,
            new ExerciseAbandonmentReportPolicy(),
            () => new Date("2026-12-13T00:00:00.000Z"),
        );

        await interactor.execute({ actor: client, limit: 3 }, output);

        assert.equal(output.response?.exercises.length, 3);
    });

    test("usa la fecha inyectada, traduce el alcance y reenvía el filtro", async () => {
        const report = gateway([
            exercise(1, "Sentadilla", [
                {
                    clientId: 9,
                    lastPerformedDate: new Date("2026-09-01T00:00:00.000Z"),
                },
            ]),
        ]);
        const output = new RecordingOutput();
        const interactor = new GetExerciseAbandonmentReportInteractor(
            report,
            new ExerciseAbandonmentReportPolicy(),
            () => new Date("2026-12-13T00:00:00.000Z"),
        );

        await interactor.execute(
            { actor: trainer, programId: 2, limit: 5 },
            output,
        );

        assert.deepEqual(report.lastScope, {
            kind: "programs",
            idTrainer: 7,
            includeValidation: false,
        });
        assert.deepEqual(report.lastFilters, { programId: 2 });
        assert.equal(
            output.response?.period.cutoffDate.toISOString(),
            "2026-12-13T00:00:00.000Z",
        );
        assert.equal(output.response?.exercises.length, 1);
    });

    test("el ADMIN consulta sin filtro de programa", async () => {
        const report = gateway([]);
        const output = new RecordingOutput();
        const interactor = new GetExerciseAbandonmentReportInteractor(
            report,
            new ExerciseAbandonmentReportPolicy(),
            () => new Date("2026-12-13T00:00:00.000Z"),
        );

        await interactor.execute({ actor: admin, limit: 10 }, output);

        assert.deepEqual(report.lastScope, { kind: "all" });
        assert.deepEqual(report.lastFilters, { programId: undefined });
        assert.equal(output.response?.summary.exercisesAnalyzed, 0);
    });
});
