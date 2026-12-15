/**
 * Pruebas de integración del flujo completo de solicitudes de ajuste de rutina.
 *
 * Requisitos:
 *   - PostgreSQL y MongoDB levantados y con los datos de ejemplo (`make db-seed`).
 *
 * Levanta una instancia efímera de la app Express con `createContainer()` en
 * puerto 0 y limpia todas las filas temporales creadas al finalizar.
 *
 * Ejecutar:
 *   npm run test:adjustment-requests
 */

import assert from "node:assert/strict";
import "dotenv/config";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, describe, test } from "node:test";
import { createContainer } from "../src/config/container.js";
import { createExpressApp } from "../src/infrastructure/web/create-express-app.js";
import { SEED_USERS, uniqueSuffix } from "./support/api.js";

let server: Server;
let baseUrl = "";
let container: Awaited<ReturnType<typeof createContainer>>;

const createdRequestIds: number[] = [];
const createdRoutineIds: number[] = [];
const originalAssignedStates = new Map<string, string | null>();
const sessions: Record<string, string> = {};

async function apiRequest(
    method: string,
    path: string,
    options: { token?: string; body?: unknown } = {},
) {
    const headers: Record<string, string> = {};
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    if (options.token !== undefined) {
        headers.Authorization = `Bearer ${options.token}`;
    }
    const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body:
            options.body === undefined
                ? undefined
                : JSON.stringify(options.body),
    });
    const text = await response.text();
    let body: any = undefined;
    if (text.length > 0) {
        try {
            body = JSON.parse(text);
        } catch {
            body = text;
        }
    }
    return { status: response.status, body };
}

async function loginAs(email: string, password: string): Promise<string> {
    const res = await apiRequest("POST", "/api/auth/login", {
        body: { email, password },
    });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    return res.body.token;
}

async function snapshotAssignment(idClient: number, idRoutine: number) {
    const key = `${idClient}:${idRoutine}`;
    if (originalAssignedStates.has(key)) return;
    const row = await container.prisma.assignedRoutine.findUnique({
        where: { idClient_idRoutine: { idClient, idRoutine } },
        select: { state: true },
    });
    originalAssignedStates.set(key, row ? row.state : null);
}

describe("API de solicitudes de ajuste de rutina", () => {
    let approvedReplacementRoutineId = 0;
    let pendingReplacementRoutineId = 0;

    before(async () => {
        container = await createContainer();
        const app = createExpressApp(container.controllers);
        await new Promise<void>((resolve) => {
            server = app.listen(0, () => resolve());
        });
        const address = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${address.port}`;

        sessions.admin = await loginAs(
            SEED_USERS.admin.email,
            SEED_USERS.admin.password,
        );
        sessions.headTrainer = await loginAs(
            SEED_USERS.headTrainer.email,
            SEED_USERS.headTrainer.password,
        );
        sessions.trainer7 = await loginAs(
            SEED_USERS.trainer7.email,
            SEED_USERS.trainer7.password,
        );
        sessions.trainer8 = await loginAs(
            SEED_USERS.trainer8.email,
            SEED_USERS.trainer8.password,
        );
        sessions.client9 = await loginAs(
            SEED_USERS.client9.email,
            SEED_USERS.client9.password,
        );
        sessions.client10 = await loginAs(
            SEED_USERS.client10.email,
            SEED_USERS.client10.password,
        );

        const suffix = uniqueSuffix();
        const approvedRoutine = await container.prisma.routine.create({
            data: {
                name: `Rutina ajuste aprobada ${suffix}`,
                strength: 1,
                cardio: 0,
                flexibility: 0,
                exercisesNumber: 1,
                idCreator: 7,
                routineBelongProgram: { create: [{ idProgram: 2 }] },
                validateRoutine: {
                    create: {
                        idValdidator: 6,
                        approved: true,
                        observations: "Aprobada para pruebas de ajuste",
                    },
                },
            },
        });
        approvedReplacementRoutineId = approvedRoutine.idRoutine;
        createdRoutineIds.push(approvedReplacementRoutineId);

        const pendingRoutine = await container.prisma.routine.create({
            data: {
                name: `Rutina ajuste pendiente ${suffix}`,
                strength: 1,
                cardio: 0,
                flexibility: 0,
                exercisesNumber: 1,
                idCreator: 7,
                routineBelongProgram: { create: [{ idProgram: 2 }] },
            },
        });
        pendingReplacementRoutineId = pendingRoutine.idRoutine;
        createdRoutineIds.push(pendingReplacementRoutineId);

        await snapshotAssignment(9, 1);
        await snapshotAssignment(10, 2);
        await snapshotAssignment(9, approvedReplacementRoutineId);
        await snapshotAssignment(10, approvedReplacementRoutineId);
    });

    after(async () => {
        if (createdRequestIds.length > 0) {
            await container.prisma.adjustmentRequest.deleteMany({
                where: { idRequest: { in: createdRequestIds } },
            });
        }

        if (createdRoutineIds.length > 0) {
            await container.prisma.isModification.deleteMany({
                where: {
                    OR: [
                        { originalRoutineId: { in: createdRoutineIds } },
                        { modificatedRoutineId: { in: createdRoutineIds } },
                    ],
                },
            });
            await container.prisma.assignedRoutine.deleteMany({
                where: { idRoutine: { in: createdRoutineIds } },
            });
            await container.prisma.validateRoutine.deleteMany({
                where: { idRoutine: { in: createdRoutineIds } },
            });
            await container.prisma.routineBelongProgram.deleteMany({
                where: { idRoutine: { in: createdRoutineIds } },
            });
            await container.prisma.routine.deleteMany({
                where: { idRoutine: { in: createdRoutineIds } },
            });
        }

        for (const [key, state] of originalAssignedStates) {
            const [idClient, idRoutine] = key.split(":").map(Number);
            if (createdRoutineIds.includes(idRoutine!)) continue;
            if (state === null) {
                await container.prisma.assignedRoutine.deleteMany({
                    where: { idClient, idRoutine },
                });
            } else {
                await container.prisma.assignedRoutine.upsert({
                    where: {
                        idClient_idRoutine: {
                            idClient: idClient!,
                            idRoutine: idRoutine!,
                        },
                    },
                    create: {
                        idClient: idClient!,
                        idRoutine: idRoutine!,
                        state,
                    },
                    update: { state },
                });
            }
        }

        await new Promise<void>((resolve) => server.close(() => resolve()));
        await container.prisma.$disconnect();
        await container.mongoConnection.close();
    });

    test("GET /api/routines/:id/adjustment-trainers lista entrenadores elegibles para el cliente", async () => {
        const res = await apiRequest(
            "GET",
            "/api/routines/1/adjustment-trainers",
            { token: sessions.client9 },
        );
        assert.equal(res.status, 200, JSON.stringify(res.body));
        assert.equal(res.body.routineId, 1);
        const ids = res.body.trainers
            .map((t: any) => t.trainerId)
            .sort((a: number, b: number) => a - b);
        // Rutina 1 pertenece a programas 1 y 2: Gojo (6) y Stark (7) tienen permisos; Escanor (8) solo en 3.
        assert.ok(ids.includes(6), `Se esperaba incluir a 6 en ${JSON.stringify(ids)}`);
        assert.ok(ids.includes(7), `Se esperaba incluir a 7 en ${JSON.stringify(ids)}`);
        assert.equal(ids.includes(8), false, `No se esperaba incluir a 8 en ${JSON.stringify(ids)}`);
    });

    test("flujo crear, cancelar, volver a abrir, pasar a revisión y rechazar", async () => {
        // Rechaza entrenador sin permiso en los programas de la rutina 1 (Escanor = 8).
        const ineligible = await apiRequest("POST", "/api/adjustment-requests", {
            token: sessions.client9,
            body: { routineId: 1, trainerId: 8, reason: "Prueba inválida" },
        });
        assert.equal(ineligible.status, 422);
        assert.equal(ineligible.body.error.code, "TRAINER_NOT_ELIGIBLE_FOR_ROUTINE");

        // Cliente 9 crea solicitud sin reason (opcional) dirigida al trainer 7.
        const created = await apiRequest("POST", "/api/adjustment-requests", {
            token: sessions.client9,
            body: { routineId: 1, trainerId: 7 },
        });
        assert.equal(created.status, 201, JSON.stringify(created.body));
        const id1 = created.body.request.id;
        createdRequestIds.push(id1);
        assert.equal(created.body.request.state, "Pendiente");
        assert.equal(created.body.request.reason, null);
        assert.equal(created.body.request.result, null);

        // No puede abrir otra mientras id1 está abierta.
        const duplicate = await apiRequest("POST", "/api/adjustment-requests", {
            token: sessions.client9,
            body: { routineId: 1, trainerId: 6, reason: "Duplicada" },
        });
        assert.equal(duplicate.status, 409);
        assert.equal(
            duplicate.body.error.code,
            "ADJUSTMENT_REQUEST_ALREADY_EXISTS",
        );

        // Cliente 9 cancela su solicitud.
        const cancelled = await apiRequest(
            "PATCH",
            `/api/adjustment-requests/${id1}`,
            {
                token: sessions.client9,
                body: { state: "Cancelada" },
            },
        );
        assert.equal(cancelled.status, 200, JSON.stringify(cancelled.body));
        assert.equal(cancelled.body.request.state, "Cancelada");

        // Ahora sí puede crear otra solicitud para la misma rutina y entrenador.
        const reopened = await apiRequest("POST", "/api/adjustment-requests", {
            token: sessions.client9,
            body: {
                routineId: 1,
                trainerId: 7,
                reason: "Molestia en hombro",
            },
        });
        assert.equal(reopened.status, 201, JSON.stringify(reopened.body));
        const id2 = reopened.body.request.id;
        createdRequestIds.push(id2);

        // Visibilidad: trainer8 y headTrainer6 (no asignado) no pueden verla; trainer7 sí.
        const forbiddenGet = await apiRequest(
            "GET",
            `/api/adjustment-requests/${id2}`,
            { token: sessions.trainer8 },
        );
        assert.equal(forbiddenGet.status, 403);

        const forbiddenHeadTrainerGet = await apiRequest(
            "GET",
            `/api/adjustment-requests/${id2}`,
            { token: sessions.headTrainer },
        );
        assert.equal(forbiddenHeadTrainerGet.status, 403);
        assert.equal(
            forbiddenHeadTrainerGet.body.error.code,
            "ADJUSTMENT_REQUEST_ACCESS_DENIED",
        );

        const headTrainerListBefore = await apiRequest(
            "GET",
            "/api/adjustment-requests",
            { token: sessions.headTrainer },
        );
        assert.equal(headTrainerListBefore.status, 200);
        assert.equal(
            headTrainerListBefore.body.items.some((i: any) => i.trainerId !== 6),
            false,
        );

        // Trainer 7 la pasa a En revisión.
        const inReview = await apiRequest(
            "PATCH",
            `/api/adjustment-requests/${id2}`,
            {
                token: sessions.trainer7,
                body: { state: "En revisión" },
            },
        );
        assert.equal(inReview.status, 200, JSON.stringify(inReview.body));
        assert.equal(inReview.body.request.state, "En revisión");

        // HeadTrainer 6 no puede resolver solicitudes asignadas a otro entrenador (aunque atienda el programa).
        const forbiddenHeadTrainerPatch = await apiRequest(
            "PATCH",
            `/api/adjustment-requests/${id2}`,
            {
                token: sessions.headTrainer,
                body: {
                    state: "Rechazado",
                    result: "Intento sin asignación",
                },
            },
        );
        assert.equal(forbiddenHeadTrainerPatch.status, 403);
        assert.equal(
            forbiddenHeadTrainerPatch.body.error.code,
            "ADJUSTMENT_REQUEST_ACCESS_DENIED",
        );

        // Trainer 7 (entrenador asignado) la rechaza sin modificar asignaciones.
        const rejected = await apiRequest(
            "PATCH",
            `/api/adjustment-requests/${id2}`,
            {
                token: sessions.trainer7,
                body: {
                    state: "Rechazado",
                    result: "Completar dos semanas antes de ajustar",
                },
            },
        );
        assert.equal(rejected.status, 200, JSON.stringify(rejected.body));
        assert.equal(rejected.body.request.state, "Rechazado");
        assert.equal(
            rejected.body.request.result,
            "Completar dos semanas antes de ajustar",
        );
        assert.notEqual(rejected.body.request.resolvedAt, null);

        const assignmentStillActive =
            await container.prisma.assignedRoutine.findUnique({
                where: { idClient_idRoutine: { idClient: 9, idRoutine: 1 } },
            });
        assert.equal(assignmentStillActive?.state, "Activo");
    });

    test("HEAD_TRAINER puede ser elegido y leer/resolver solicitudes asignadas a él", async () => {
        const created = await apiRequest("POST", "/api/adjustment-requests", {
            token: sessions.client9,
            body: {
                routineId: 1,
                trainerId: 6,
                reason: "Consulta directa al jefe de sala",
            },
        });
        assert.equal(created.status, 201, JSON.stringify(created.body));
        const requestId = created.body.request.id;
        createdRequestIds.push(requestId);

        const getOwn = await apiRequest(
            "GET",
            `/api/adjustment-requests/${requestId}`,
            { token: sessions.headTrainer },
        );
        assert.equal(getOwn.status, 200, JSON.stringify(getOwn.body));
        assert.equal(getOwn.body.request.trainerId, 6);

        const listOwn = await apiRequest(
            "GET",
            "/api/adjustment-requests",
            { token: sessions.headTrainer },
        );
        assert.equal(listOwn.status, 200, JSON.stringify(listOwn.body));
        assert.ok(listOwn.body.items.some((i: any) => i.id === requestId));
        assert.equal(
            listOwn.body.items.some((i: any) => i.trainerId !== 6),
            false,
        );

        const rejected = await apiRequest(
            "PATCH",
            `/api/adjustment-requests/${requestId}`,
            {
                token: sessions.headTrainer,
                body: {
                    state: "Rechazado",
                    result: "Mantener carga actual",
                },
            },
        );
        assert.equal(rejected.status, 200, JSON.stringify(rejected.body));
        assert.equal(rejected.body.request.state, "Rechazado");
        assert.equal(rejected.body.request.result, "Mantener carga actual");
    });

    test("aplicar ajuste actualiza Solicitud_Ajuste, Es_Modificacion y Rutina_Asignada", async () => {
        // Cliente 10 tiene rutina 2 asignada en Activo (programa 2, trainer 7 tiene permiso).
        const created = await apiRequest("POST", "/api/adjustment-requests", {
            token: sessions.client10,
            body: {
                routineId: 2,
                trainerId: 7,
                reason: "Quiero más intensidad",
            },
        });
        assert.equal(created.status, 201, JSON.stringify(created.body));
        const requestId = created.body.request.id;
        createdRequestIds.push(requestId);

        // Rechaza rutina nueva no aprobada.
        const unapproved = await apiRequest(
            "PATCH",
            `/api/adjustment-requests/${requestId}`,
            {
                token: sessions.trainer7,
                body: {
                    state: "Aplicado",
                    newRoutineId: pendingReplacementRoutineId,
                },
            },
        );
        assert.equal(unapproved.status, 409);
        assert.equal(unapproved.body.error.code, "ROUTINE_NOT_APPROVED");

        // Aplica con rutina aprobada.
        const applied = await apiRequest(
            "PATCH",
            `/api/adjustment-requests/${requestId}`,
            {
                token: sessions.trainer7,
                body: {
                    state: "Aplicado",
                    newRoutineId: approvedReplacementRoutineId,
                },
            },
        );
        assert.equal(applied.status, 200, JSON.stringify(applied.body));
        assert.equal(applied.body.request.state, "Aplicado");
        assert.equal(
            applied.body.request.result,
            `2->${approvedReplacementRoutineId}`,
        );
        assert.notEqual(applied.body.request.resolvedAt, null);

        const oldAssignment = await container.prisma.assignedRoutine.findUnique({
            where: { idClient_idRoutine: { idClient: 10, idRoutine: 2 } },
        });
        assert.equal(oldAssignment?.state, "Inactivo");

        const newAssignment = await container.prisma.assignedRoutine.findUnique({
            where: {
                idClient_idRoutine: {
                    idClient: 10,
                    idRoutine: approvedReplacementRoutineId,
                },
            },
        });
        assert.equal(newAssignment?.state, "Activo");

        const modification = await container.prisma.isModification.findUnique({
            where: {
                originalRoutineId_modificatedRoutineId: {
                    originalRoutineId: 2,
                    modificatedRoutineId: approvedReplacementRoutineId,
                },
            },
        });
        assert.ok(modification, "Debe registrarse la fila en Es_Modificacion");

        // Listado con filtros: client10 ve su solicitud Aplicado.
        const listClient = await apiRequest(
            "GET",
            "/api/adjustment-requests?state=Aplicado&routineId=2",
            { token: sessions.client10 },
        );
        assert.equal(listClient.status, 200, JSON.stringify(listClient.body));
        assert.ok(
            listClient.body.items.some((item: any) => item.id === requestId),
        );
    });

    test("OpenAPI expone las rutas de solicitudes de ajuste", async () => {
        const res = await apiRequest("GET", "/openapi.json");
        assert.equal(res.status, 200);
        assert.ok(res.body.paths["/api/adjustment-requests"]);
        assert.ok(res.body.paths["/api/adjustment-requests/{id}"]);
        assert.ok(res.body.paths["/api/routines/{id}/adjustment-trainers"]);
    });

    test("peticiones concurrentes no duplican solicitud abierta y reutilizar ajuste previo funciona", async () => {
        // Cliente 10 ahora tiene `approvedReplacementRoutineId` Activo y rutina 2 Inactivo.
        // No puede pedir ajuste sobre rutina 2 (ya está Inactivo).
        const inactiveRoutineReq = await apiRequest(
            "POST",
            "/api/adjustment-requests",
            {
                token: sessions.client10,
                body: { routineId: 2, trainerId: 7, reason: "Ya inactiva" },
            },
        );
        assert.equal(inactiveRoutineReq.status, 409);
        assert.equal(
            inactiveRoutineReq.body.error.code,
            "ROUTINE_ASSIGNMENT_NOT_ACTIVE",
        );

        // Dos peticiones simultáneas sobre su rutina activa actual (`approvedReplacementRoutineId`).
        const [first, second] = await Promise.all([
            apiRequest("POST", "/api/adjustment-requests", {
                token: sessions.client10,
                body: {
                    routineId: approvedReplacementRoutineId,
                    trainerId: 7,
                    reason: "Concurrente 1",
                },
            }),
            apiRequest("POST", "/api/adjustment-requests", {
                token: sessions.client10,
                body: {
                    routineId: approvedReplacementRoutineId,
                    trainerId: 7,
                    reason: "Concurrente 2",
                },
            }),
        ]);
        const statuses = [first.status, second.status].sort();
        assert.deepEqual(statuses, [201, 409]);
        const winner = first.status === 201 ? first : second;
        const reqId = winner.body.request.id;
        createdRequestIds.push(reqId);

        // Reasignar de vuelta a rutina 2 (que ya existía en Rutina_Asignada como Inactivo) debe hacer upsert sin error.
        const reapplied = await apiRequest(
            "PATCH",
            `/api/adjustment-requests/${reqId}`,
            {
                token: sessions.admin,
                body: { state: "Aplicado", newRoutineId: 2 },
            },
        );
        assert.equal(reapplied.status, 200, JSON.stringify(reapplied.body));
        assert.equal(
            reapplied.body.request.result,
            `${approvedReplacementRoutineId}->2`,
        );

        const routine2Back = await container.prisma.assignedRoutine.findUnique({
            where: { idClient_idRoutine: { idClient: 10, idRoutine: 2 } },
        });
        assert.equal(routine2Back?.state, "Activo");
    });

    test("validaciones de roles, filtros y entradas inválidas", async () => {
        const nonClientCreate = await apiRequest(
            "POST",
            "/api/adjustment-requests",
            {
                token: sessions.trainer7,
                body: { routineId: 1, trainerId: 7 },
            },
        );
        assert.equal(nonClientCreate.status, 403);
        assert.equal(
            nonClientCreate.body.error.code,
            "ADJUSTMENT_REQUEST_ACCESS_DENIED",
        );

        const missingGet = await apiRequest(
            "GET",
            "/api/adjustment-requests/999999",
            { token: sessions.admin },
        );
        assert.equal(missingGet.status, 404);
        assert.equal(
            missingGet.body.error.code,
            "ADJUSTMENT_REQUEST_NOT_FOUND",
        );

        const badDateRange = await apiRequest(
            "GET",
            "/api/adjustment-requests?dateFrom=2026-12-20&dateTo=2026-12-10",
            { token: sessions.admin },
        );
        assert.equal(badDateRange.status, 400);
        assert.equal(badDateRange.body.error.code, "INVALID_DATA");

        const trainerList = await apiRequest(
            "GET",
            "/api/adjustment-requests",
            { token: sessions.trainer8 },
        );
        assert.equal(trainerList.status, 200);
        // Escanor (8) no es destinatario de las solicitudes creadas para 6 o 7.
        assert.equal(
            trainerList.body.items.some((i: any) => i.trainerId !== 8),
            false,
        );
    });
});
