/**
 * Pruebas de integración de la asignación de rutinas (POST /api/routines/:id/assignments).
 *
 * Regla R6: la rutina debe compartir al menos un programa activo con una
 * inscripción `Activo` del cliente. Aplica a todos los actores, incluido el
 * ADMIN. Un TRAINER o HEAD_TRAINER además debe atender todos esos programas.
 *
 * Requisitos:
 *   - PostgreSQL levantado, migrado y con los datos de ejemplo (`make db-migrate` y `make db-seed`;
 *     si la base tiene datos extra, usa `make reset` para partir del seed limpio).
 *   - Backend en marcha (`make start` o `npm run dev`).
 *
 * Ejecutar:
 *   npm run test:assign-routine
 */

import assert from "node:assert/strict";
import "dotenv/config";
import { after, before, describe, test } from "node:test";
import { createPrismaClient } from "../src/infrastructure/database/prisma/prisma-client.js";
import { assertError, login, request, SEED_USERS } from "./support/api.js";

const prisma = createPrismaClient(process.env.DATABASE_URL ?? "");
const tokens: Record<string, string> = {};

const TEMP_PREFIX = "__Asignacion:";

async function cleanupTempData(): Promise<void> {
    const routines = await prisma.routine.findMany({
        where: { name: { startsWith: TEMP_PREFIX } },
        select: { idRoutine: true },
    });
    const routineIds = routines.map((routine) => routine.idRoutine);
    if (routineIds.length > 0) {
        await prisma.session.deleteMany({
            where: { idRoutine: { in: routineIds } },
        });
        await prisma.assignedRoutine.deleteMany({
            where: { idRoutine: { in: routineIds } },
        });
        await prisma.validateRoutine.deleteMany({
            where: { idRoutine: { in: routineIds } },
        });
        await prisma.routineBelongProgram.deleteMany({
            where: { idRoutine: { in: routineIds } },
        });
        await prisma.routine.deleteMany({
            where: { idRoutine: { in: routineIds } },
        });
    }

    const programs = await prisma.trainingProgram.findMany({
        where: { name: { startsWith: TEMP_PREFIX } },
        select: { idProgram: true },
    });
    const programIds = programs.map((program) => program.idProgram);
    if (programIds.length > 0) {
        await prisma.programEnrollment.deleteMany({
            where: { idProgram: { in: programIds } },
        });
        await prisma.trainingProgram.deleteMany({
            where: { idProgram: { in: programIds } },
        });
    }
}

async function setEnrollmentState(
    idClient: number,
    idProgram: number,
): Promise<{ state: string }> {
    const current = await prisma.programEnrollment.findUnique({
        where: { idClient_idProgram: { idClient, idProgram } },
        select: { state: true },
    });
    assert.ok(current, `Debe existir la inscripción ${idClient}/${idProgram}`);
    return current;
}

// Crea programas temporales activos y una rutina que pertenece a todos ellos.
async function createTempProgramsWithRoutine(
    label: string,
    programCount: number,
): Promise<{ programIds: number[]; routineId: number }> {
    const programIds: number[] = [];
    for (let index = 0; index < programCount; index++) {
        const program = await prisma.trainingProgram.create({
            data: {
                name: `${TEMP_PREFIX} ${label} ${index}__`,
                active: true,
                objective: "Prueba de desactivación de programa",
                description:
                    "Programa temporal para verificar la desactivación de rutinas asignadas.",
            },
            select: { idProgram: true },
        });
        programIds.push(program.idProgram);
    }

    const routine = await prisma.routine.create({
        data: {
            name: `${TEMP_PREFIX} rutina ${label}__`,
            date: new Date("2026-12-03"),
            strength: 1,
            flexibility: 0,
            cardio: 0,
            exercisesNumber: 3,
            automaticGeneration: false,
            idCreator: 6,
        },
        select: { idRoutine: true },
    });

    await prisma.routineBelongProgram.createMany({
        data: programIds.map((idProgram) => ({
            idProgram,
            idRoutine: routine.idRoutine,
        })),
    });

    return { programIds, routineId: routine.idRoutine };
}

async function assignmentState(
    idClient: number,
    idRoutine: number,
): Promise<string | undefined> {
    const row = await prisma.assignedRoutine.findUnique({
        where: { idClient_idRoutine: { idClient, idRoutine } },
        select: { state: true },
    });
    return row?.state;
}

async function deactivateProgram(
    idProgram: number,
): Promise<void> {
    const response = await request("PATCH", `/api/programs/${idProgram}`, {
        token: tokens.admin,
        body: { active: false },
    });
    assert.equal(response.status, 200, JSON.stringify(response.body));
}

describe("Asignación de rutinas (POST /api/routines/:id/assignments)", () => {
    before(async () => {
        tokens.admin = await login(
            SEED_USERS.admin.email,
            SEED_USERS.admin.password,
        );
        tokens.trainer7 = await login(
            SEED_USERS.trainer7.email,
            SEED_USERS.trainer7.password,
        );
        tokens.trainer12 = await login(
            SEED_USERS.trainer12.email,
            SEED_USERS.trainer12.password,
        );
        await cleanupTempData();
    });

    after(async () => {
        await cleanupTempData();
        await prisma.$disconnect();
    });

    test("ni el TRAINER ni el ADMIN asignan con la inscripción Inactivo", async () => {
        // Derek (10) está inscrito en el programa 2 y la rutina 1 pertenece a
        // los programas 1 y 2. Se fuerza la baja para comprobar la regla.
        const enrollmentKey = { idClient: 10, idProgram: 2 };
        const original = await setEnrollmentState(
            enrollmentKey.idClient,
            enrollmentKey.idProgram,
        );

        try {
            await prisma.programEnrollment.update({
                where: { idClient_idProgram: enrollmentKey },
                data: { state: "Inactivo" },
            });

            assertError(
                await request("POST", "/api/routines/1/assignments", {
                    token: tokens.trainer7,
                    body: { clientId: 10 },
                }),
                409,
                "ROUTINE_NOT_SHARED_WITH_CLIENT",
            );
            assertError(
                await request("POST", "/api/routines/1/assignments", {
                    token: tokens.admin,
                    body: { clientId: 10 },
                }),
                409,
                "ROUTINE_NOT_SHARED_WITH_CLIENT",
            );
        } finally {
            await prisma.programEnrollment.update({
                where: { idClient_idProgram: enrollmentKey },
                data: { state: original.state },
            });
        }
    });

    test("ni el TRAINER ni el ADMIN asignan con la inscripción Completado", async () => {
        // Héctor (19) tiene la inscripción del programa 4 en Completado.
        // La rutina 9 pertenece al programa 4 y el entrenador 12 lo atiende.
        assertError(
            await request("POST", "/api/routines/9/assignments", {
                token: tokens.trainer12,
                body: { clientId: 19 },
            }),
            409,
            "ROUTINE_NOT_SHARED_WITH_CLIENT",
        );
        assertError(
            await request("POST", "/api/routines/9/assignments", {
                token: tokens.admin,
                body: { clientId: 19 },
            }),
            409,
            "ROUTINE_NOT_SHARED_WITH_CLIENT",
        );
    });

    test("con inscripción Activo el TRAINER y el ADMIN pueden asignar", async () => {
        const pendingRequest = await prisma.assignmentRequest.findUnique({
            where: { clientId_routineId: { clientId: 10, routineId: 1 } },
        });

        try {
            // El entrenador 7 atiende el programa 2 y Derek está Activo.
            const trainerAssignment = await request(
                "POST",
                "/api/routines/1/assignments",
                { token: tokens.trainer7, body: { clientId: 10 } },
            );
            assert.equal(trainerAssignment.status, 201);
            assert.deepEqual(trainerAssignment.body, {
                assignment: { routineId: 1, clientId: 10 },
            });

            await prisma.assignedRoutine.deleteMany({
                where: { idClient: 10, idRoutine: 1 },
            });

            // El ADMIN también puede asignar cuando hay programa activo.
            const adminAssignment = await request(
                "POST",
                "/api/routines/1/assignments",
                { token: tokens.admin, body: { clientId: 10 } },
            );
            assert.equal(adminAssignment.status, 201);
            assert.deepEqual(adminAssignment.body, {
                assignment: { routineId: 1, clientId: 10 },
            });
        } finally {
            await prisma.assignedRoutine.deleteMany({
                where: { idClient: 10, idRoutine: 1 },
            });
            await prisma.assignmentRequest.deleteMany({
                where: { clientId: 10, routineId: 1 },
            });
            if (pendingRequest !== null) {
                await prisma.assignmentRequest.create({
                    data: {
                        clientId: pendingRequest.clientId,
                        routineId: pendingRequest.routineId,
                        date: pendingRequest.date,
                        type: pendingRequest.type,
                    },
                });
            }
        }
    });

    test("el ADMIN no asigna una rutina de un programa inactivo", async () => {
        // Aunque la inscripción esté Activo, un programa pausado no cuenta
        // como programa compartido.
        const program = await prisma.trainingProgram.create({
            data: {
                name: `${TEMP_PREFIX} programa inactivo__`,
                active: false,
                objective: "Prueba de programa inactivo",
                description:
                    "Programa temporal inactivo para verificar la asignación.",
            },
        });
        const routine = await prisma.routine.create({
            data: {
                name: `${TEMP_PREFIX} rutina de programa inactivo__`,
                date: new Date("2026-12-03"),
                strength: 1,
                flexibility: 0,
                cardio: 0,
                exercisesNumber: 3,
                automaticGeneration: false,
                idCreator: 6,
            },
        });

        try {
            await prisma.routineBelongProgram.create({
                data: {
                    idProgram: program.idProgram,
                    idRoutine: routine.idRoutine,
                },
            });
            await prisma.validateRoutine.create({
                data: {
                    idValdidator: 6,
                    idRoutine: routine.idRoutine,
                    date: new Date("2026-12-03"),
                    approved: true,
                    observations: "Rutina temporal aprobada para la prueba.",
                },
            });
            await prisma.programEnrollment.create({
                data: {
                    idClient: 10,
                    idProgram: program.idProgram,
                    registrationDate: new Date("2026-12-03"),
                    state: "Activo",
                },
            });

            assertError(
                await request(
                    "POST",
                    `/api/routines/${routine.idRoutine}/assignments`,
                    { token: tokens.admin, body: { clientId: 10 } },
                ),
                409,
                "ROUTINE_NOT_SHARED_WITH_CLIENT",
            );
        } finally {
            await cleanupTempData();
        }
    });

    test("no reactiva una asignación si la rutina solo comparte un programa inactivo", async () => {
        // Camila (20) tiene asignada la rutina 6, que solo pertenece al
        // programa 5 (inactivo). Reactivarla no debe saltarse la regla de
        // programas activos.
        const key = { idClient: 20, idRoutine: 6 };
        const original = await prisma.assignedRoutine.findUnique({
            where: { idClient_idRoutine: key },
            select: { state: true },
        });
        assert.ok(original);

        try {
            await prisma.assignedRoutine.update({
                where: { idClient_idRoutine: key },
                data: { state: "Inactivo" },
            });

            assertError(
                await request("PATCH", "/api/routines/6/assignments/20", {
                    token: tokens.admin,
                    body: { state: "Activo" },
                }),
                409,
                "ROUTINE_NOT_SHARED_WITH_CLIENT",
            );
        } finally {
            await prisma.assignedRoutine.update({
                where: { idClient_idRoutine: key },
                data: { state: original.state },
            });
        }
    });

    test("desactivar un programa desasigna la rutina si era su único programa activo compartido", async () => {
        const { programIds, routineId } = await createTempProgramsWithRoutine(
            "desactivar unico programa",
            1,
        );
        const [programId] = programIds;

        try {
            await prisma.programEnrollment.create({
                data: { idClient: 10, idProgram: programId!, state: "Activo" },
            });
            await prisma.assignedRoutine.create({
                data: { idClient: 10, idRoutine: routineId, state: "Activo" },
            });

            await deactivateProgram(programId!);

            assert.equal(await assignmentState(10, routineId), "Inactivo");
        } finally {
            await cleanupTempData();
        }
    });

    test("desactivar un programa conserva la asignación si comparte otro programa activo", async () => {
        const { programIds, routineId } = await createTempProgramsWithRoutine(
            "desactivar con otro activo",
            2,
        );
        const [firstProgram, secondProgram] = programIds;

        try {
            for (const idProgram of programIds) {
                await prisma.programEnrollment.create({
                    data: { idClient: 10, idProgram, state: "Activo" },
                });
            }
            await prisma.assignedRoutine.create({
                data: { idClient: 10, idRoutine: routineId, state: "Activo" },
            });

            await deactivateProgram(firstProgram!);
            assert.equal(await assignmentState(10, routineId), "Activo");

            await deactivateProgram(secondProgram!);
            assert.equal(await assignmentState(10, routineId), "Inactivo");
        } finally {
            await cleanupTempData();
        }
    });

    test("desactivar un programa desasigna la rutina si la inscripción del otro programa no está Activo", async () => {
        const { programIds, routineId } = await createTempProgramsWithRoutine(
            "desactivar con inscripcion inactiva",
            2,
        );
        const [firstProgram, secondProgram] = programIds;

        try {
            await prisma.programEnrollment.create({
                data: { idClient: 10, idProgram: firstProgram!, state: "Activo" },
            });
            await prisma.programEnrollment.create({
                data: {
                    idClient: 10,
                    idProgram: secondProgram!,
                    state: "Inactivo",
                },
            });
            await prisma.assignedRoutine.create({
                data: { idClient: 10, idRoutine: routineId, state: "Activo" },
            });

            await deactivateProgram(firstProgram!);

            assert.equal(await assignmentState(10, routineId), "Inactivo");
        } finally {
            await cleanupTempData();
        }
    });
});
