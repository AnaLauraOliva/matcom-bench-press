/**
 * Pruebas de integración del ordenamiento (`sortBy`/`sortOrder`) de los listados.
 *
 * Requisitos: PostgreSQL con seed y backend en marcha.
 * Ejecutar: npm run test:sorting
 *
 * Las verificaciones son monotónicas para no depender de los ids exactos del
 * seed, salvo en los listados donde el id es el campo ordenado.
 */

import assert from "node:assert/strict";
import { before, describe, test } from "node:test";
import {
    assertError,
    login,
    request,
    SEED_USERS,
} from "./support/api.js";

const sessions = { admin: "", headTrainer: "", client: "" };

type SortValue = string | number | boolean | null;

function compareValues(a: SortValue, b: SortValue): number {
    if (typeof a === "number" && typeof b === "number") return a - b;
    if (typeof a === "boolean" && typeof b === "boolean") {
        return Number(a) - Number(b);
    }
    return String(a).localeCompare(String(b), "es", { sensitivity: "base" });
}

/** Comprueba que la secuencia respeta el orden pedido (ignora nulos). */
function assertMonotonic<T>(
    items: readonly T[],
    value: (item: T) => SortValue,
    order: "asc" | "desc",
    label: string,
): void {
    for (let index = 1; index < items.length; index += 1) {
        const previous = value(items[index - 1]!);
        const current = value(items[index]!);
        if (previous === null || current === null) continue;
        const comparison = compareValues(previous, current);
        assert.ok(
            order === "asc" ? comparison <= 0 : comparison >= 0,
            `${label}: ${String(previous)} y ${String(current)} rompen el orden ${order} en la posición ${index}.`,
        );
    }
}

/** Comprueba que el id principal es estrictamente decreciente. */
function assertStrictDescending<T>(
    items: readonly T[],
    id: (item: T) => number,
    label: string,
): void {
    for (let index = 1; index < items.length; index += 1) {
        assert.ok(
            id(items[index - 1]!) > id(items[index]!),
            `${label}: los ids no son estrictamente decrecientes en la posición ${index}.`,
        );
    }
}

async function get(path: string, token: string): Promise<any> {
    const response = await request("GET", path, { token });
    assert.equal(response.status, 200, JSON.stringify(response.body));
    return response.body;
}

before(async () => {
    sessions.admin = await login(
        SEED_USERS.admin.email,
        SEED_USERS.admin.password,
    );
    sessions.headTrainer = await login(
        SEED_USERS.headTrainer.email,
        SEED_USERS.headTrainer.password,
    );
    sessions.client = await login(
        SEED_USERS.client9.email,
        SEED_USERS.client9.password,
    );
});

describe("Ordenamiento de listados", () => {
    test("gestión de sedes por cantidad de clientes y por id", async () => {
        const byClients = await get(
            "/api/locations/manage?sortBy=clientsCount&sortOrder=desc&limit=100",
            sessions.admin,
        );
        assertMonotonic(
            byClients.items,
            (row: any) => row.clientsCount,
            "desc",
            "sedes por clientes",
        );

        const byId = await get(
            "/api/locations/manage?sortBy=idLocation&sortOrder=desc&limit=100",
            sessions.admin,
        );
        assertStrictDescending(
            byId.items,
            (row: any) => row.idLocation,
            "sedes por id",
        );
    });

    test("ejercicios por id descendente", async () => {
        const exercises = await get(
            "/api/exercises?sortBy=id&sortOrder=desc&limit=100",
            sessions.admin,
        );
        assertStrictDescending(exercises.items, (row: any) => row.id, "ejercicios");
    });

    test("programas por id, rutinas y clientes inscritos", async () => {
        const byId = await get(
            "/api/programs?sortBy=programId&sortOrder=desc&limit=100",
            sessions.admin,
        );
        assertStrictDescending(
            byId.programs,
            (row: any) => row.programId,
            "programas por id",
        );

        const byRoutines = await get(
            "/api/programs?sortBy=routineCount&sortOrder=desc&limit=100",
            sessions.admin,
        );
        assertMonotonic(
            byRoutines.programs,
            (row: any) => row.routineCount,
            "desc",
            "programas por rutinas",
        );

        const byClients = await get(
            "/api/programs?sortBy=enrolledClientsCount&sortOrder=asc&limit=100",
            sessions.admin,
        );
        assertMonotonic(
            byClients.programs,
            (row: any) => row.enrolledClientsCount,
            "asc",
            "programas por clientes",
        );
    });

    test("rutinas por fecha y por nombre", async () => {
        const byDate = await get(
            "/api/routines?sortBy=date&sortOrder=asc&limit=100",
            sessions.admin,
        );
        assertMonotonic(
            byDate.routines,
            (row: any) => new Date(row.date).getTime(),
            "asc",
            "rutinas por fecha",
        );

        const byName = await get(
            "/api/routines?sortBy=name&sortOrder=asc&limit=100",
            sessions.admin,
        );
        assertMonotonic(
            byName.routines,
            (row: any) => row.name,
            "asc",
            "rutinas por nombre",
        );
    });

    test("clientes por edad y entrenadores por fecha de registro", async () => {
        const clients = await get(
            "/api/clients?sortBy=age&sortOrder=desc&limit=100",
            sessions.admin,
        );
        assertMonotonic(
            clients.items,
            (row: any) => row.age,
            "desc",
            "clientes por edad",
        );

        const trainers = await get(
            "/api/trainers?sortBy=registerDate&sortOrder=desc&limit=100",
            sessions.admin,
        );
        assertMonotonic(
            trainers.items,
            (row: any) => new Date(row.registerDate).getTime(),
            "desc",
            "entrenadores por registro",
        );
    });

    test("sesiones por duración y por fecha", async () => {
        const byDuration = await get(
            "/api/sessions?sortBy=durationMinutes&sortOrder=asc&limit=100",
            sessions.admin,
        );
        assertMonotonic(
            byDuration.items,
            (row: any) => row.durationMinutes,
            "asc",
            "sesiones por duración",
        );

        const byDate = await get(
            "/api/sessions?sortBy=date&sortOrder=desc&limit=100",
            sessions.admin,
        );
        assertMonotonic(
            byDate.items,
            (row: any) => new Date(row.date).getTime(),
            "desc",
            "sesiones por fecha",
        );
    });

    test("solicitudes de ajuste por fecha y por cliente", async () => {
        const byDate = await get(
            "/api/adjustment-requests?sortBy=date&sortOrder=asc&limit=100",
            sessions.admin,
        );
        assertMonotonic(
            byDate.items,
            (row: any) => new Date(row.date).getTime(),
            "asc",
            "solicitudes de ajuste por fecha",
        );

        const byClient = await get(
            "/api/adjustment-requests?sortBy=clientName&sortOrder=desc&limit=100",
            sessions.admin,
        );
        assertMonotonic(
            byClient.items,
            (row: any) => row.clientName,
            "desc",
            "solicitudes de ajuste por cliente",
        );
    });

    test("rutinas asignadas a un cliente por estado de asignación", async () => {
        const body = await get(
            "/api/clients/15/routines?sortBy=assignmentState&sortOrder=asc",
            sessions.admin,
        );
        assertMonotonic(
            body.routines,
            (row: any) => row.assignmentState,
            "asc",
            "rutinas del cliente por estado",
        );

        const active = await get(
            "/api/clients/15/routines?sortBy=active&sortOrder=desc",
            sessions.admin,
        );
        assertMonotonic(
            active.routines,
            (row: any) => row.active,
            "desc",
            "rutinas del cliente por asignación activa",
        );
    });

    test("el cliente ordena sus propias rutinas", async () => {
        const body = await get(
            "/api/routines?sortBy=active&sortOrder=desc",
            sessions.client,
        );
        assertMonotonic(
            body.routines,
            (row: any) => row.active ?? false,
            "desc",
            "rutinas propias por asignación activa",
        );
    });

    test("programas de un cliente por fecha de inscripción", async () => {
        const body = await get(
            "/api/clients/9/programs?sortBy=registrationDate&sortOrder=asc",
            sessions.admin,
        );
        assertMonotonic(
            body.enrollments,
            (row: any) => new Date(row.registrationDate).getTime(),
            "asc",
            "inscripciones por fecha",
        );
    });

    test("programas de un entrenador por id descendente", async () => {
        const body = await get(
            "/api/trainers/6/programs?sortBy=programId&sortOrder=desc",
            sessions.admin,
        );
        assertStrictDescending(
            body.programs,
            (row: any) => row.programId,
            "programas del entrenador",
        );
    });

    test("rutinas de un programa por fuerza y por estado de validación", async () => {
        const byStrength = await get(
            "/api/programs/1/routines?sortBy=strength&sortOrder=desc&limit=100",
            sessions.admin,
        );
        assertMonotonic(
            byStrength.routines,
            (row: any) => row.parameters.strength,
            "desc",
            "rutinas por fuerza",
        );

        const byValidation = await get(
            "/api/programs/1/routines?sortBy=validationStatus&sortOrder=asc&limit=100",
            sessions.admin,
        );
        assertMonotonic(
            byValidation.routines,
            (row: any) => row.validation.status,
            "asc",
            "rutinas por estado de validación",
        );
    });

    test("rutinas pendientes y validadas por fecha", async () => {
        const pending = await get(
            "/api/validation/routines?sortBy=programName&sortOrder=desc&limit=100",
            sessions.headTrainer,
        );
        assertMonotonic(
            pending.routines,
            (row: any) => row.program.name,
            "desc",
            "pendientes por programa",
        );

        const validated = await get(
            "/api/validators/13/routines?sortBy=date&sortOrder=asc&limit=100",
            sessions.admin,
        );
        assertMonotonic(
            validated.validations,
            (row: any) => new Date(row.validationDate).getTime(),
            "asc",
            "validaciones por fecha",
        );
    });

    test("rutinas validadas por programas", async () => {
        const byProgramAsc = await get(
            "/api/validators/13/routines?sortBy=programs&sortOrder=asc&limit=100",
            sessions.admin,
        );
        assertMonotonic(
            byProgramAsc.validations,
            (row: any) =>
                row.programs.map((program: any) => program.name).join(", "),
            "asc",
            "validaciones por programas",
        );

        const byProgramDesc = await get(
            "/api/validators/13/routines?sortBy=programs&sortOrder=desc&limit=100",
            sessions.admin,
        );
        assertMonotonic(
            byProgramDesc.validations,
            (row: any) =>
                row.programs.map((program: any) => program.name).join(", "),
            "desc",
            "validaciones por programas",
        );
    });

    test("rechaza campos de orden desconocidos", async () => {
        const exercises = await request("GET", "/api/exercises?sortBy=nope", {
            token: sessions.admin,
        });
        assertError(exercises, 400, "INVALID_DATA");

        const sessionsResponse = await request(
            "GET",
            "/api/sessions?sortBy=nope",
            { token: sessions.admin },
        );
        assertError(sessionsResponse, 400, "INVALID_DATA");

        const locations = await request(
            "GET",
            "/api/locations/manage?sortBy=nope",
            { token: sessions.admin },
        );
        assertError(locations, 400, "INVALID_DATA");
    });
});

describe("Ordenamiento de reportes agregados", () => {
    test("progreso: cada tabla respeta su propio orden", async () => {
        const report = await get(
            "/api/report/progress?recentLimit=5&programSortBy=programName&programSortOrder=asc&routineSortBy=routineName&routineSortOrder=desc&clientSortBy=clientName&clientSortOrder=desc&monthSortBy=month&monthSortOrder=desc&sessionSortBy=date&sessionSortOrder=asc",
            sessions.admin,
        );

        assertMonotonic(
            report.byProgram,
            (row: any) => row.programName,
            "asc",
            "programas del progreso",
        );
        assertMonotonic(
            report.byRoutine,
            (row: any) => row.routineName,
            "desc",
            "rutinas del progreso",
        );
        assertMonotonic(
            report.byClient,
            (row: any) => row.clientName,
            "desc",
            "clientes del progreso",
        );
        assertMonotonic(
            report.byMonth,
            (row: any) => row.month,
            "desc",
            "meses del progreso",
        );
        assertMonotonic(
            report.recentSessions,
            (row: any) => new Date(row.date).getTime(),
            "asc",
            "sesiones recientes del progreso",
        );
    });

    test("abandono: ordena el top seleccionado y recalcula el puesto", async () => {
        const report = await get(
            "/api/report/exercise-abandonment?limit=10&sortBy=name&sortOrder=asc",
            sessions.admin,
        );

        assertMonotonic(
            report.exercises,
            (row: any) => row.name,
            "asc",
            "top de abandono por nombre",
        );
        report.exercises.forEach((row: any, index: number) => {
            assert.equal(row.rank, index + 1);
        });
    });

    test("intensidad: ordena la comparación y las filas por nivel", async () => {
        const report = await get(
            "/api/report/intensity-performance?comparisonSortBy=programName&comparisonSortOrder=desc&intensitySortBy=averagePerformance&intensitySortOrder=desc",
            sessions.admin,
        );

        assertMonotonic(
            report.comparison,
            (row: any) => row.programName,
            "desc",
            "comparación por programa",
        );
        for (const program of report.programs) {
            assertMonotonic(
                program.byIntensity,
                (row: any) => row.averagePerformance,
                "desc",
                `intensidades del programa ${program.programId}`,
            );
        }
    });

    test("ajustes: ordena clientes y la agrupación por sede", async () => {
        const report = await get(
            "/api/report/adjustment-performance?sortBy=clientName&sortOrder=desc&locationProgramSortBy=locationName&locationProgramSortOrder=asc",
            sessions.admin,
        );

        assertMonotonic(
            report.rows,
            (row: any) => row.clientName,
            "desc",
            "clientes con ajustes",
        );
        assertMonotonic(
            report.byLocationProgram,
            (row: any) => row.locationName,
            "asc",
            "agrupación por sede",
        );
    });

    test("top de ejercicios: ordena ranking, grupos y ejercicios internos", async () => {
        const report = await get(
            "/api/programs/1/top-exercises?limit=50&sortBy=name&sortOrder=desc&exerciseSortBy=routinesCount&exerciseSortOrder=asc&intensitySortBy=intensity&intensitySortOrder=asc&muscleGroupSortBy=name&muscleGroupSortOrder=desc",
            sessions.admin,
        );

        assertMonotonic(
            report.exercises,
            (row: any) => row.name,
            "desc",
            "ranking de ejercicios",
        );
        assertMonotonic(
            report.byIntensity,
            (row: any) => row.intensity,
            "asc",
            "intensidades del top",
        );
        assertMonotonic(
            report.byMuscleGroup,
            (row: any) => row.name,
            "desc",
            "grupos musculares del top",
        );
        for (const group of report.byMuscleGroup) {
            assertMonotonic(
                group.exercises,
                (row: any) => row.routinesCount,
                "asc",
                `ejercicios del grupo ${group.name}`,
            );
        }
    });

    test("rechaza campos de orden desconocidos en los reportes", async () => {
        for (const path of [
            "/api/report/progress?programSortBy=nope",
            "/api/report/exercise-abandonment?sortBy=nope",
            "/api/report/intensity-performance?intensitySortBy=nope",
            "/api/report/adjustment-performance?sortBy=nope",
            "/api/programs/1/top-exercises?sortBy=nope",
        ]) {
            assertError(
                await request("GET", path, { token: sessions.admin }),
                400,
                "INVALID_DATA",
            );
        }
    });
});
