/**
 * Pruebas unitarias del agregado del reporte de progreso.
 * No requieren base de datos ni backend en marcha.
 *
 * Ejecutar:
 *   npm run test:progress-report:unit
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { IProgressSession } from "../src/domain/entities/reports/progress-report.js";
import {
    buildProgressMetrics,
    buildProgressReport,
} from "../src/domain/services/reports/progress-report-builder.js";

function makeSession(
    overrides: Partial<IProgressSession> = {},
): IProgressSession {
    return {
        sessionId: 1,
        clientId: 9,
        clientName: "Light Yagami",
        routineId: 1,
        routineName: "Fuerza cuerpo completo",
        programs: [{ id: 1, name: "Hipertrofia inicial" }],
        date: new Date("2026-10-15T00:00:00.000Z"),
        durationMinutes: 60,
        completionRate: 50,
        executedExercises: 4,
        completedExercises: 2,
        totalRoutineExercises: 5,
        ...overrides,
    };
}

function metricsByProgramId(
    report: ReturnType<typeof buildProgressReport>,
): Map<number, (typeof report.byProgram)[number]> {
    return new Map(report.byProgram.map((point) => [point.programId, point]));
}

describe("buildProgressMetrics", () => {
    test("calcula promedios, totales y fechas extremas", () => {
        const metrics = buildProgressMetrics([
            makeSession({
                sessionId: 1,
                date: new Date("2026-10-15T00:00:00.000Z"),
                durationMinutes: 60,
                completionRate: 50,
                executedExercises: 4,
                completedExercises: 2,
                totalRoutineExercises: 5,
            }),
            makeSession({
                sessionId: 2,
                date: new Date("2026-10-17T00:00:00.000Z"),
                durationMinutes: 80,
                completionRate: 100,
                executedExercises: 5,
                completedExercises: 5,
                totalRoutineExercises: 5,
            }),
            makeSession({
                sessionId: 3,
                date: new Date("2026-11-02T00:00:00.000Z"),
                durationMinutes: 100,
                completionRate: 75,
                executedExercises: 4,
                completedExercises: 3,
                totalRoutineExercises: 5,
            }),
        ]);

        assert.equal(metrics.sessions, 3);
        assert.equal(metrics.totalMinutes, 240);
        assert.equal(metrics.averageDurationMinutes, 80);
        assert.equal(metrics.averageCompletionRate, 75);
        assert.equal(metrics.completedExercises, 10);
        assert.equal(metrics.executedExercises, 13);
        assert.equal(metrics.totalRoutineExercises, 15);
        assert.equal(
            metrics.firstSessionDate?.toISOString(),
            "2026-10-15T00:00:00.000Z",
        );
        assert.equal(
            metrics.lastSessionDate?.toISOString(),
            "2026-11-02T00:00:00.000Z",
        );
        assert.equal("completionRateChange" in metrics, false);
    });

    test("sin sesiones devuelve métricas neutras", () => {
        assert.deepEqual(buildProgressMetrics([]), {
            sessions: 0,
            totalMinutes: 0,
            averageDurationMinutes: 0,
            averageCompletionRate: 0,
            completedExercises: 0,
            executedExercises: 0,
            totalRoutineExercises: 0,
            firstSessionDate: null,
            lastSessionDate: null,
        });
    });
});

describe("buildProgressReport", () => {
    const sessions: readonly IProgressSession[] = [
        makeSession({
            sessionId: 1,
            date: new Date("2026-10-15T00:00:00.000Z"),
            programs: [
                { id: 1, name: "Hipertrofia inicial" },
                { id: 2, name: "Resistencia general" },
            ],
        }),
        makeSession({
            sessionId: 2,
            date: new Date("2026-10-20T00:00:00.000Z"),
            durationMinutes: 80,
            completionRate: 100,
            programs: [
                { id: 1, name: "Hipertrofia inicial" },
                { id: 2, name: "Resistencia general" },
            ],
        }),
        makeSession({
            sessionId: 3,
            clientId: 10,
            clientName: "Derek Hale",
            routineId: 2,
            routineName: "Resistencia básica",
            date: new Date("2026-11-05T00:00:00.000Z"),
            durationMinutes: 70,
            completionRate: 75,
            completedExercises: 3,
            programs: [{ id: 2, name: "Resistencia general" }],
        }),
    ];

    const receivedPrograms = [
        { id: 1, name: "Hipertrofia inicial" },
        { id: 2, name: "Resistencia general" },
        { id: 3, name: "Movilidad y Bienestar" },
    ];

    test("agrupa por mes en orden cronológico", () => {
        const report = buildProgressReport(
            sessions,
            null,
            10,
            receivedPrograms,
        );

        assert.deepEqual(
            report.byMonth.map((point) => point.month),
            ["2026-10", "2026-11"],
        );
        assert.equal(report.byMonth[0]?.sessions, 2);
        assert.equal(report.byMonth[0]?.totalMinutes, 140);
        assert.equal(report.byMonth[0]?.averageCompletionRate, 75);
        assert.equal(report.byMonth[1]?.sessions, 1);
    });

    test("incluye programas recibidos sin sesiones con métricas en cero", () => {
        const report = buildProgressReport(
            sessions,
            null,
            10,
            receivedPrograms,
        );
        const byProgram = metricsByProgramId(report);
        const empty = byProgram.get(3);

        assert.ok(empty);
        assert.equal(empty.programName, "Movilidad y Bienestar");
        assert.equal(empty.sessions, 0);
        assert.equal(empty.totalMinutes, 0);
        assert.equal(empty.averageDurationMinutes, 0);
        assert.equal(empty.averageCompletionRate, 0);
        assert.equal(empty.firstSessionDate, null);
        assert.equal(empty.lastSessionDate, null);
        assert.equal("completionRateChange" in empty, false);
    });

    test("no atribuye una sesión a un programa que no está en el conjunto recibido/permitido", () => {
        const report = buildProgressReport(
            [
                makeSession({
                    sessionId: 4,
                    programs: [
                        { id: 1, name: "Hipertrofia inicial" },
                        { id: 4, name: "Programa sin permiso" },
                    ],
                }),
            ],
            null,
            10,
            receivedPrograms,
        );
        const byProgram = metricsByProgramId(report);

        assert.equal(byProgram.get(1)?.sessions, 1);
        assert.equal(byProgram.has(4), false);
    });

    test("una rutina en un programa recibido y otro no solo suma al recibido", () => {
        const report = buildProgressReport(
            [
                makeSession({
                    sessionId: 5,
                    programs: [
                        { id: 1, name: "Hipertrofia inicial" },
                        { id: 4, name: "Programa sin permiso" },
                    ],
                }),
            ],
            null,
            10,
            receivedPrograms,
        );
        const byProgram = metricsByProgramId(report);

        assert.equal(byProgram.get(1)?.sessions, 1);
        assert.equal(byProgram.has(4), false);
        assert.equal(report.summary.sessions, 1);
    });

    test("cuenta una sesión en cada programa recibido al que pertenece su rutina", () => {
        const report = buildProgressReport(
            sessions,
            null,
            10,
            receivedPrograms,
        );
        const byProgram = metricsByProgramId(report);

        assert.equal(byProgram.get(1)?.sessions, 2);
        assert.equal(byProgram.get(1)?.totalMinutes, 140);
        assert.equal(byProgram.get(2)?.sessions, 3);
        assert.equal(byProgram.get(2)?.totalMinutes, 210);
        assert.equal(report.summary.sessions, 3);
    });

    test("con programId limita byProgram y las métricas del reporte", () => {
        const report = buildProgressReport(
            sessions,
            null,
            10,
            receivedPrograms,
            2,
        );

        assert.deepEqual(
            report.byProgram.map((point) => point.programId),
            [2],
        );
        assert.equal(report.byProgram[0]?.sessions, 3);
        assert.equal(report.summary.sessions, 3);
    });

    test("agrupa por rutina y por cliente con sus totales", () => {
        const report = buildProgressReport(
            sessions,
            null,
            10,
            receivedPrograms,
        );

        assert.deepEqual(
            report.byRoutine.map((point) => point.routineId),
            [2, 1],
        );
        assert.equal(report.byRoutine[0]?.sessions, 1);
        assert.equal(report.byRoutine[1]?.sessions, 2);

        assert.deepEqual(
            report.byClient.map((point) => point.clientId),
            [10, 9],
        );
        assert.equal(report.byClient[0]?.sessions, 1);
        assert.equal(report.byClient[1]?.sessions, 2);
    });

    test("recentSessions ordena de más reciente a más antigua y respeta el límite", () => {
        const report = buildProgressReport(
            sessions,
            null,
            2,
            receivedPrograms,
        );

        assert.deepEqual(
            report.recentSessions.map((session) => session.sessionId),
            [3, 2],
        );
    });

    test("conserva el cliente consultado cuando se indica", () => {
        const report = buildProgressReport(
            sessions,
            { id: 9, name: "Light Yagami" },
            10,
            receivedPrograms,
        );

        assert.deepEqual(report.client, { id: 9, name: "Light Yagami" });
    });
});
