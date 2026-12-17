/**
 * Pruebas de limpieza de solicitudes pendientes al desactivar o borrar
 * programas, rutinas y clientes.
 *
 * Usan dobles de Prisma: no necesitan base de datos ni servidor.
 *
 * Ejecutar:
 *   npm run test:request-cleanup
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { PrismaClient } from "../src/infrastructure/database/prisma/prisma-client.js";
import { PrismaProgramManagementDataSource } from "../src/infrastructure/database/prisma/programs/prisma-program-management-data-source.js";
import { PrismaRoutineDataSource } from "../src/infrastructure/database/prisma/routines/prisma-routine-data-source.js";
import { PrismaUserProfileDataSource } from "../src/infrastructure/database/prisma/users/prisma-user-profile-data-source.js";

// Los dobles solo implementan los métodos que usan los flujos bajo prueba.
const asPrisma = (fake: unknown): PrismaClient => fake as PrismaClient;

function programPrisma(options?: {
    readonly programActive?: boolean;
    readonly assignments?: readonly { idClient: number; idRoutine: number }[];
    readonly otherActiveSharedCounts?: readonly number[];
}) {
    const deleted: unknown[] = [];
    const deactivated: { idClient: number; idRoutine: number }[] = [];
    const otherActiveSharedCounts = [...(options?.otherActiveSharedCounts ?? [])];
    const tx = {
        trainingProgram: {
            findUnique: async () => ({
                idProgram: 1,
                active: options?.programActive ?? true,
            }),
            update: async () => ({ idProgram: 1 }),
        },
        programCoversGroup: {
            deleteMany: async () => ({ count: 0 }),
            createMany: async () => ({ count: 0 }),
        },
        enrollmentRequest: {
            deleteMany: async (args: unknown) => {
                deleted.push(args);
                return { count: 1 };
            },
        },
        assignedRoutine: {
            findMany: async () => options?.assignments ?? [],
            update: async (args: {
                where: { idClient_idRoutine: { idClient: number; idRoutine: number } };
                data: { state: string };
            }) => {
                deactivated.push(args.where.idClient_idRoutine);
                return { ...args.where.idClient_idRoutine, state: args.data.state };
            },
        },
        routineBelongProgram: {
            count: async () => otherActiveSharedCounts.shift() ?? 0,
        },
    };
    const prisma = {
        $transaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> =>
            fn(tx),
    };
    return { prisma: asPrisma(prisma), deleted, deactivated };
}

function routinePrisma() {
    const calls: string[] = [];
    const table = (name: string) => ({
        deleteMany: async () => {
            calls.push(name);
            return { count: 1 };
        },
    });
    const prisma = {
        session: table("session"),
        assignmentRequest: table("assignmentRequest"),
        assignedRoutine: table("assignedRoutine"),
        adjustmentRequest: table("adjustmentRequest"),
        isModification: table("isModification"),
        validateRoutine: table("validateRoutine"),
        routineValidationHistory: table("routineValidationHistory"),
        includesExercise: table("includesExercise"),
        routineBelongProgram: table("routineBelongProgram"),
        routine: table("routine"),
        $transaction: async (operations: Promise<unknown>[]) =>
            Promise.all(operations),
    };
    return { prisma: asPrisma(prisma), calls };
}

function userPrisma() {
    const deleted: string[] = [];
    const tx = {
        $executeRaw: async () => 1,
        user: {
            findUnique: async () => ({ active: true, admin: null }),
            count: async () => 0,
            update: async () => ({ idUser: 9 }),
        },
        enrollmentRequest: {
            deleteMany: async () => {
                deleted.push("enrollmentRequest");
                return { count: 1 };
            },
        },
        assignmentRequest: {
            deleteMany: async () => {
                deleted.push("assignmentRequest");
                return { count: 1 };
            },
        },
    };
    const prisma = {
        $transaction: async <T>(fn: (tx: unknown) => Promise<T>): Promise<T> =>
            fn(tx),
    };
    return { prisma: asPrisma(prisma), deleted };
}

describe("Limpieza al desactivar un programa", () => {
    test("elimina las solicitudes de inscripción del programa", async () => {
        const { prisma, deleted } = programPrisma();
        const dataSource = new PrismaProgramManagementDataSource(prisma);

        const updated = await dataSource.updateProgram(1, { active: false });

        assert.equal(updated, true);
        assert.deepEqual(deleted, [{ where: { trainingProgramId: 1 } }]);
    });

    test("no elimina solicitudes si el programa sigue activo", async () => {
        const { prisma, deleted } = programPrisma();
        const dataSource = new PrismaProgramManagementDataSource(prisma);

        await dataSource.updateProgram(1, { active: true, name: "Nuevo" });

        assert.deepEqual(deleted, []);
    });

    test("desactiva las rutinas asignadas que pierden su único programa activo compartido", async () => {
        const { prisma, deactivated } = programPrisma({
            assignments: [{ idClient: 10, idRoutine: 3 }],
            otherActiveSharedCounts: [0],
        });
        const dataSource = new PrismaProgramManagementDataSource(prisma);

        const updated = await dataSource.updateProgram(1, { active: false });

        assert.equal(updated, true);
        assert.deepEqual(deactivated, [{ idClient: 10, idRoutine: 3 }]);
    });

    test("conserva las rutinas asignadas que comparten otro programa activo", async () => {
        const { prisma, deactivated } = programPrisma({
            assignments: [{ idClient: 10, idRoutine: 3 }],
            otherActiveSharedCounts: [1],
        });
        const dataSource = new PrismaProgramManagementDataSource(prisma);

        await dataSource.updateProgram(1, { active: false });

        assert.deepEqual(deactivated, []);
    });

    test("no toca las asignaciones si el programa ya estaba inactivo", async () => {
        const { prisma, deactivated } = programPrisma({
            programActive: false,
            assignments: [{ idClient: 10, idRoutine: 3 }],
        });
        const dataSource = new PrismaProgramManagementDataSource(prisma);

        await dataSource.updateProgram(1, { active: false });

        assert.deepEqual(deactivated, []);
    });
});

describe("Limpieza al eliminar una rutina", () => {
    test("elimina las solicitudes de asignación de la rutina", async () => {
        const { prisma, calls } = routinePrisma();
        const dataSource = new PrismaRoutineDataSource(prisma);

        await dataSource.deleteById(3);

        assert.ok(calls.includes("assignmentRequest"));
        assert.ok(calls.includes("routine"));
    });
});

describe("Limpieza al desactivar o eliminar un cliente", () => {
    test("desactivar elimina sus solicitudes de inscripción y asignación", async () => {
        const { prisma, deleted } = userPrisma();
        const dataSource = new PrismaUserProfileDataSource(prisma);

        const outcome = await dataSource.deactivateById(9);

        assert.equal(outcome, "ok");
        assert.deepEqual(deleted, [
            "enrollmentRequest",
            "assignmentRequest",
        ]);
    });

    test("borrar también elimina sus solicitudes pendientes", async () => {
        const { prisma, deleted } = userPrisma();
        const dataSource = new PrismaUserProfileDataSource(prisma);

        const outcome = await dataSource.deleteById(9);

        assert.equal(outcome, "ok");
        assert.deepEqual(deleted, [
            "enrollmentRequest",
            "assignmentRequest",
        ]);
    });
});
