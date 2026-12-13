/**
 * Pruebas de integración de las solicitudes de creación de rutinas.
 * Endpoints:
 *   POST  /api/request/routine_creation
 *   GET   /api/request/routine_creation
 *   PATCH /api/request/routine_creation/:id
 *
 * Requisitos:
 *   - PostgreSQL levantado, migrado y con los datos de ejemplo.
 *   - Backend en marcha (`make start` o `npm run dev`).
 *
 * Ejecutar:
 *   npm run test:routine-creation-request
 */

import assert from "node:assert/strict";
import "dotenv/config";
import { after, before, describe, test } from "node:test";
import { createPrismaClient } from "../src/infrastructure/database/prisma/prisma-client.js";
import {
    assertError,
    login,
    request,
    SEED_USERS,
} from "./support/api.js";

const prisma = createPrismaClient(process.env.DATABASE_URL ?? "");
const tokens = {
    admin: "",
    headTrainer6: "",
    headTrainer13: "",
    trainer7: "",
    trainer8: "",
    client9: "",
};

const PREFIX = "__RCR__";
let sequence = 0;

function uniqueMessage(label: string): string {
    sequence += 1;
    return `${PREFIX} ${label} ${sequence}__`;
}

function today(): string {
    return new Date().toISOString().slice(0, 10);
}

function query(params: Record<string, string | number | undefined>): string {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined) search.set(key, String(value));
    }
    const text = search.toString();
    return text.length === 0 ? "" : `?${text}`;
}

async function cleanup(): Promise<void> {
    await prisma.routineCreationRequest.deleteMany({
        where: { message: { startsWith: PREFIX } },
    });
}

async function createViaApi(
    token: string,
    message: string,
    programIds: number[],
): Promise<any> {
    const response = await request("POST", "/api/request/routine_creation", {
        token,
        body: { message, programIds },
    });
    assert.equal(
        response.status,
        201,
        `No se pudo crear la solicitud: ${JSON.stringify(response.body)}`,
    );
    return response.body.request;
}

async function insertDirect(options: {
    headTrainerId: number;
    message: string;
    programIds: number[];
    state?: "PENDIENTE" | "ACEPTADA" | "CANCELADA";
    date?: Date;
}): Promise<any> {
    const row = await prisma.routineCreationRequest.create({
        data: {
            idHeadTrainer: options.headTrainerId,
            message: options.message,
            state: options.state ?? "PENDIENTE",
            date: options.date ?? new Date(),
            programs: {
                create: options.programIds.map((idProgram) => ({
                    idProgram,
                })),
            },
        },
    });
    // La entidad pública usa `id`; Prisma devuelve `idRequest`.
    return { ...row, id: row.idRequest };
}

async function listRequests(
    token: string,
    params: Record<string, string | number | undefined> = {},
): Promise<any[]> {
    const response = await request(
        "GET",
        `/api/request/routine_creation${query(params)}`,
        { token },
    );
    assert.equal(
        response.status,
        200,
        `El listado falló: ${JSON.stringify(response.body)}`,
    );
    return response.body.requests;
}

function ids(requests: readonly any[]): number[] {
    return requests.map((item) => item.id).sort((a, b) => a - b);
}

describe("Solicitudes de creación de rutinas", () => {
    before(async () => {
        tokens.admin = await login(
            SEED_USERS.admin.email,
            SEED_USERS.admin.password,
        );
        tokens.headTrainer6 = await login(
            SEED_USERS.headTrainer.email,
            SEED_USERS.headTrainer.password,
        );
        tokens.headTrainer13 = await login(
            SEED_USERS.headTrainer13.email,
            SEED_USERS.headTrainer13.password,
        );
        tokens.trainer7 = await login(
            SEED_USERS.trainer7.email,
            SEED_USERS.trainer7.password,
        );
        tokens.trainer8 = await login(
            SEED_USERS.trainer8.email,
            SEED_USERS.trainer8.password,
        );
        tokens.client9 = await login(
            SEED_USERS.client9.email,
            SEED_USERS.client9.password,
        );
        await cleanup();
    });

    after(async () => {
        await cleanup();
        await prisma.$disconnect();
    });

    describe("Creación y validación", () => {
        test("un jefe de sala crea una solicitud con nombres de programas", async () => {
            const message = uniqueMessage("crear");
            const created = await createViaApi(tokens.headTrainer6, message, [
                1, 2,
            ]);

            assert.equal(created.headTrainerId, 6);
            assert.equal(created.headTrainerName, "Satoru Gojo");
            assert.equal(created.message, message);
            assert.equal(created.state, "PENDIENTE");
            assert.deepEqual(
                created.programs.map((program: any) => program.id).sort(),
                [1, 2],
            );
            assert.deepEqual(
                created.programs.map((program: any) => program.name).sort(),
                ["Hipertrofia inicial", "Resistencia general"],
            );
        });

        test("solo un jefe de sala puede crear la solicitud", async () => {
            for (const token of [
                tokens.trainer7,
                tokens.admin,
                tokens.client9,
            ]) {
                assertError(
                    await request("POST", "/api/request/routine_creation", {
                        token,
                        body: {
                            message: uniqueMessage("rol"),
                            programIds: [1],
                        },
                    }),
                    403,
                    "ROUTINE_CREATION_REQUEST_ACCESS_DENIED",
                );
            }
        });

        test("exige permiso de validación en todos los programas", async () => {
            assertError(
                await request("POST", "/api/request/routine_creation", {
                    token: tokens.headTrainer6,
                    body: {
                        message: uniqueMessage("validacion"),
                        programIds: [1, 4],
                    },
                }),
                403,
                "ROUTINE_CREATION_REQUEST_ACCESS_DENIED",
            );
        });

        test("rechaza programas inexistentes o inactivos", async () => {
            assertError(
                await request("POST", "/api/request/routine_creation", {
                    token: tokens.headTrainer6,
                    body: {
                        message: uniqueMessage("inexistente"),
                        programIds: [99],
                    },
                }),
                404,
                "PROGRAM_NOT_FOUND",
            );

            // El programa 5 está inactivo en el seed.
            assertError(
                await request("POST", "/api/request/routine_creation", {
                    token: tokens.headTrainer6,
                    body: {
                        message: uniqueMessage("inactivo"),
                        programIds: [5],
                    },
                }),
                409,
                "PROGRAM_INACTIVE",
            );
        });

        test("valida el cuerpo de la solicitud", async () => {
            assertError(
                await request("POST", "/api/request/routine_creation", {
                    token: tokens.headTrainer6,
                    body: { message: "   ", programIds: [1] },
                }),
                400,
                "INVALID_DATA",
            );
            assertError(
                await request("POST", "/api/request/routine_creation", {
                    token: tokens.headTrainer6,
                    body: { message: "Rutina", programIds: [] },
                }),
                400,
                "INVALID_DATA",
            );
            assertError(
                await request("POST", "/api/request/routine_creation", {
                    token: tokens.headTrainer6,
                    body: { message: "Rutina", programIds: ["1"] },
                }),
                400,
                "INVALID_DATA",
            );
        });

        test("elimina programas duplicados", async () => {
            const created = await createViaApi(
                tokens.headTrainer6,
                uniqueMessage("duplicado"),
                [1, 1, 2],
            );
            assert.deepEqual(
                created.programs.map((program: any) => program.id).sort(),
                [1, 2],
            );
        });
    });

    describe("Visibilidad por rol", () => {
        test("el admin ve todo, el creador ve lo suyo y los demás solo lo atendible", async () => {
            const tag = uniqueMessage("visibilidad");
            const program1 = await createViaApi(
                tokens.headTrainer6,
                `${tag} A`,
                [1],
            );
            const program2 = await createViaApi(
                tokens.headTrainer6,
                `${tag} B`,
                [2],
            );
            const both = await createViaApi(
                tokens.headTrainer6,
                `${tag} C`,
                [1, 2],
            );
            const program4 = await insertDirect({
                headTrainerId: 13,
                message: `${tag} D`,
                programIds: [4],
            });
            // Solicitud pendiente en el programa 1 creada por otro jefe de sala.
            const otherProgram1 = await insertDirect({
                headTrainerId: 13,
                message: `${tag} E`,
                programIds: [1],
            });

            const admin = await listRequests(tokens.admin, { search: tag });
            assert.deepEqual(
                ids(admin),
                ids([program1, program2, both, program4, otherProgram1]),
            );
            assert.ok(
                admin.every(
                    (item: any) =>
                        typeof item.headTrainerName === "string" &&
                        item.headTrainerName.length > 0 &&
                        item.programs.every(
                            (program: any) =>
                                typeof program.name === "string" &&
                                program.name.length > 0,
                        ),
                ),
            );

            const creator = await listRequests(tokens.headTrainer6, {
                search: tag,
            });
            assert.deepEqual(
                ids(creator),
                ids([program1, program2, both, otherProgram1]),
            );

            const trainer7 = await listRequests(tokens.trainer7, {
                search: tag,
            });
            assert.deepEqual(ids(trainer7), [program2.id]);

            const trainer8 = await listRequests(tokens.trainer8, {
                search: tag,
            });
            assert.deepEqual(ids(trainer8), []);

            const headTrainer13 = await listRequests(tokens.headTrainer13, {
                search: tag,
            });
            // El jefe de sala 13 es el creador de D y E, así que ve ambas.
            assert.deepEqual(
                ids(headTrainer13),
                ids([program4, otherProgram1]),
            );
        });

        test("los clientes no pueden consultar el listado", async () => {
            assertError(
                await request("GET", "/api/request/routine_creation", {
                    token: tokens.client9,
                }),
                403,
                "ROUTINE_CREATION_REQUEST_ACCESS_DENIED",
            );
        });

        test("el creador ve sus solicitudes aceptadas y canceladas; el entrenador solo las pendientes", async () => {
            const tag = uniqueMessage("estados-visibles");

            const pending = await createViaApi(
                tokens.headTrainer6,
                `${tag} pendiente`,
                [2],
            );
            const accepted = await createViaApi(
                tokens.headTrainer6,
                `${tag} aceptada`,
                [2],
            );
            const cancelled = await createViaApi(
                tokens.headTrainer6,
                `${tag} cancelada`,
                [2],
            );

            await request(
                "PATCH",
                `/api/request/routine_creation/${accepted.id}`,
                { token: tokens.admin, body: { state: "ACEPTADA" } },
            );
            await request(
                "PATCH",
                `/api/request/routine_creation/${cancelled.id}`,
                { token: tokens.headTrainer6, body: { state: "CANCELADA" } },
            );

            const creator = await listRequests(tokens.headTrainer6, {
                search: tag,
            });
            assert.deepEqual(
                ids(creator),
                ids([pending, accepted, cancelled]),
            );

            const trainer7 = await listRequests(tokens.trainer7, {
                search: tag,
            });
            assert.deepEqual(ids(trainer7), [pending.id]);
        });

        test("el jefe de sala creador ve sus propias solicitudes resueltas", async () => {
            const tag = uniqueMessage("propias-resueltas");
            const accepted = await insertDirect({
                headTrainerId: 13,
                message: `${tag} aceptada`,
                programIds: [4],
                state: "ACEPTADA",
            });
            const cancelled = await insertDirect({
                headTrainerId: 13,
                message: `${tag} cancelada`,
                programIds: [5],
                state: "CANCELADA",
            });

            const visible = await listRequests(tokens.headTrainer13, {
                search: tag,
            });
            assert.deepEqual(ids(visible), ids([accepted, cancelled]));
        });
    });

    describe("Aceptación y cancelación", () => {
        test("un entrenador con permiso en todos los programas acepta", async () => {
            const created = await createViaApi(
                tokens.headTrainer6,
                uniqueMessage("aceptar-trainer"),
                [2],
            );
            const response = await request(
                "PATCH",
                `/api/request/routine_creation/${created.id}`,
                { token: tokens.trainer7, body: { state: "ACEPTADA" } },
            );
            assert.equal(response.status, 200);
            assert.equal(response.body.request.state, "ACEPTADA");
        });

        test("un entrenador sin permiso en todos los programas no puede aceptar", async () => {
            const created = await createViaApi(
                tokens.headTrainer6,
                uniqueMessage("aceptar-sin-permiso"),
                [1, 2],
            );
            assertError(
                await request(
                    "PATCH",
                    `/api/request/routine_creation/${created.id}`,
                    { token: tokens.trainer7, body: { state: "ACEPTADA" } },
                ),
                403,
                "ROUTINE_CREATION_REQUEST_ACCESS_DENIED",
            );
        });

        test("el admin acepta cualquier solicitud pendiente", async () => {
            const created = await createViaApi(
                tokens.headTrainer6,
                uniqueMessage("aceptar-admin"),
                [1, 2],
            );
            const response = await request(
                "PATCH",
                `/api/request/routine_creation/${created.id}`,
                { token: tokens.admin, body: { state: "ACEPTADA" } },
            );
            assert.equal(response.status, 200);
            assert.equal(response.body.request.state, "ACEPTADA");
        });

        test("el jefe de sala creador y el admin pueden cancelar", async () => {
            const own = await createViaApi(
                tokens.headTrainer6,
                uniqueMessage("cancelar-propia"),
                [1],
            );
            const cancelled = await request(
                "PATCH",
                `/api/request/routine_creation/${own.id}`,
                { token: tokens.headTrainer6, body: { state: "CANCELADA" } },
            );
            assert.equal(cancelled.status, 200);
            assert.equal(cancelled.body.request.state, "CANCELADA");

            const other = await createViaApi(
                tokens.headTrainer6,
                uniqueMessage("cancelar-admin"),
                [1],
            );
            const byAdmin = await request(
                "PATCH",
                `/api/request/routine_creation/${other.id}`,
                { token: tokens.admin, body: { state: "CANCELADA" } },
            );
            assert.equal(byAdmin.status, 200);
            assert.equal(byAdmin.body.request.state, "CANCELADA");
        });

        test("un entrenador u otro jefe de sala no pueden cancelar", async () => {
            const created = await createViaApi(
                tokens.headTrainer6,
                uniqueMessage("cancelar-ajena"),
                [1],
            );
            assertError(
                await request(
                    "PATCH",
                    `/api/request/routine_creation/${created.id}`,
                    { token: tokens.trainer7, body: { state: "CANCELADA" } },
                ),
                403,
                "ROUTINE_CREATION_REQUEST_ACCESS_DENIED",
            );
            assertError(
                await request(
                    "PATCH",
                    `/api/request/routine_creation/${created.id}`,
                    {
                        token: tokens.headTrainer13,
                        body: { state: "CANCELADA" },
                    },
                ),
                403,
                "ROUTINE_CREATION_REQUEST_ACCESS_DENIED",
            );
        });

        test("una solicitud resuelta no admite otra transición", async () => {
            const created = await createViaApi(
                tokens.headTrainer6,
                uniqueMessage("resuelta"),
                [1],
            );
            const accepted = await request(
                "PATCH",
                `/api/request/routine_creation/${created.id}`,
                { token: tokens.admin, body: { state: "ACEPTADA" } },
            );
            assert.equal(accepted.status, 200);

            assertError(
                await request(
                    "PATCH",
                    `/api/request/routine_creation/${created.id}`,
                    { token: tokens.admin, body: { state: "CANCELADA" } },
                ),
                409,
                "ROUTINE_CREATION_REQUEST_INVALID_TRANSITION",
            );
        });

        test("valida la transición, el id y el cuerpo", async () => {
            assertError(
                await request(
                    "PATCH",
                    "/api/request/routine_creation/999999",
                    { token: tokens.admin, body: { state: "ACEPTADA" } },
                ),
                404,
                "ROUTINE_CREATION_REQUEST_NOT_FOUND",
            );

            const created = await createViaApi(
                tokens.headTrainer6,
                uniqueMessage("body"),
                [1],
            );
            for (const state of ["PENDIENTE", "OTRO"]) {
                assertError(
                    await request(
                        "PATCH",
                        `/api/request/routine_creation/${created.id}`,
                        { token: tokens.admin, body: { state } },
                    ),
                    400,
                    "INVALID_DATA",
                );
            }
        });
    });

    describe("Filtros y orden", () => {
        // Se crean una vez por prueba para aislar los filtros.
        async function setupFilters(tag: string) {
            const alfa = await createViaApi(
                tokens.headTrainer6,
                `${tag} alfa`,
                [1],
            );
            const beta = await createViaApi(
                tokens.headTrainer6,
                `${tag} beta`,
                [2],
            );
            const gamma = await createViaApi(
                tokens.headTrainer13,
                `${tag} gamma`,
                [4],
            );
            const delta = await insertDirect({
                headTrainerId: 13,
                message: `${tag} delta`,
                programIds: [4],
                state: "CANCELADA",
                date: new Date("2026-11-01T00:00:00.000Z"),
            });
            const epsilon = await insertDirect({
                headTrainerId: 13,
                message: `${tag} epsilon`,
                programIds: [1],
                state: "ACEPTADA",
                date: new Date("2026-11-02T00:00:00.000Z"),
            });
            return { alfa, beta, gamma, delta, epsilon };
        }

        test("filtra por estado", async () => {
            const tag = uniqueMessage("filtro-estado");
            const rows = await setupFilters(tag);

            const pending = await listRequests(tokens.admin, {
                search: tag,
                state: "PENDIENTE",
            });
            assert.deepEqual(
                ids(pending),
                ids([rows.alfa, rows.beta, rows.gamma]),
            );

            const accepted = await listRequests(tokens.admin, {
                search: tag,
                state: "ACEPTADA",
            });
            assert.deepEqual(ids(accepted), [rows.epsilon.id]);

            const cancelled = await listRequests(tokens.admin, {
                search: tag,
                state: "CANCELADA",
            });
            assert.deepEqual(ids(cancelled), [rows.delta.id]);
        });

        test("filtra por jefe de sala, mensaje y programa", async () => {
            const tag = uniqueMessage("filtro-campos");
            const rows = await setupFilters(tag);

            const byHeadTrainer = await listRequests(tokens.admin, {
                search: tag,
                headTrainerName: "Rafael",
            });
            assert.deepEqual(
                ids(byHeadTrainer),
                ids([rows.gamma, rows.delta, rows.epsilon]),
            );

            const byMessage = await listRequests(tokens.admin, {
                search: tag,
                message: "alfa",
            });
            assert.deepEqual(ids(byMessage), [rows.alfa.id]);

            const byProgram = await listRequests(tokens.admin, {
                search: tag,
                programName: "Fuerza avanzada",
            });
            assert.deepEqual(ids(byProgram), ids([rows.gamma, rows.delta]));

            const bySearch = await listRequests(tokens.admin, {
                search: "Rafael",
                message: tag,
            });
            assert.deepEqual(
                ids(bySearch),
                ids([rows.gamma, rows.delta, rows.epsilon]),
            );
        });

        test("filtra por día y por rango de fechas", async () => {
            const tag = uniqueMessage("filtro-fechas");
            const rows = await setupFilters(tag);

            const byDay = await listRequests(tokens.admin, {
                search: tag,
                date: today(),
            });
            assert.deepEqual(
                ids(byDay),
                ids([rows.alfa, rows.beta, rows.gamma]),
            );

            const byRange = await listRequests(tokens.admin, {
                search: tag,
                dateFrom: "2026-11-01",
                dateTo: "2026-11-02",
            });
            assert.deepEqual(ids(byRange), ids([rows.delta, rows.epsilon]));
        });

        test("ordena por todos los campos visibles", async () => {
            const tag = uniqueMessage("orden");
            const rows = await setupFilters(tag);

            const byMessage = await listRequests(tokens.admin, {
                search: tag,
                sortBy: "message",
                sortOrder: "asc",
            });
            assert.deepEqual(
                byMessage.map((item: any) => item.message),
                [
                    `${tag} alfa`,
                    `${tag} beta`,
                    `${tag} delta`,
                    `${tag} epsilon`,
                    `${tag} gamma`,
                ],
            );

            const byHeadTrainer = await listRequests(tokens.admin, {
                search: tag,
                sortBy: "headTrainerName",
                sortOrder: "asc",
            });
            assert.deepEqual(
                byHeadTrainer.slice(0, 3).map((item: any) => item.headTrainerName),
                ["Rafael Duarte", "Rafael Duarte", "Rafael Duarte"],
            );
            assert.deepEqual(
                byHeadTrainer.slice(3).map((item: any) => item.headTrainerName),
                ["Satoru Gojo", "Satoru Gojo"],
            );

            const byState = await listRequests(tokens.admin, {
                search: tag,
                sortBy: "state",
                sortOrder: "asc",
            });
            assert.deepEqual(
                byState.map((item: any) => item.state),
                ["ACEPTADA", "CANCELADA", "PENDIENTE", "PENDIENTE", "PENDIENTE"],
            );

            const byProgram = await listRequests(tokens.admin, {
                search: tag,
                sortBy: "programName",
                sortOrder: "asc",
            });
            const programNames = byProgram.map(
                (item: any) => item.programs[0].name,
            );
            assert.deepEqual(programNames, [
                "Fuerza avanzada",
                "Fuerza avanzada",
                "Hipertrofia inicial",
                "Hipertrofia inicial",
                "Resistencia general",
            ]);

            const byDate = await listRequests(tokens.admin, {
                search: tag,
                sortBy: "date",
                sortOrder: "asc",
            });
            assert.deepEqual(
                byDate.slice(0, 2).map((item: any) => item.id),
                [rows.delta.id, rows.epsilon.id],
            );

            const descending = await listRequests(tokens.admin, {
                search: tag,
                sortBy: "message",
                sortOrder: "desc",
            });
            assert.equal(descending[0].id, rows.gamma.id);
        });

        test("rechaza filtros y campos de orden inválidos", async () => {
            for (const sortBy of ["id", "headTrainerId", "programId"]) {
                assertError(
                    await request(
                        "GET",
                        `/api/request/routine_creation${query({ sortBy })}`,
                        { token: tokens.admin },
                    ),
                    400,
                    "INVALID_DATA",
                );
            }

            assertError(
                await request(
                    "GET",
                    `/api/request/routine_creation${query({
                        date: "2026-12-12",
                        dateFrom: "2026-12-01",
                    })}`,
                    { token: tokens.admin },
                ),
                400,
                "INVALID_DATA",
            );

            assertError(
                await request(
                    "GET",
                    `/api/request/routine_creation${query({
                        dateFrom: "2026-12-20",
                        dateTo: "2026-12-01",
                    })}`,
                    { token: tokens.admin },
                ),
                400,
                "INVALID_DATA",
            );
        });
    });
});
