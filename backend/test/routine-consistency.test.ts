/**
 * Pruebas del mecanismo de consistencia entre las rutinas de PostgreSQL y sus
 * estructuras en MongoDB.
 *
 * Usan dobles de los gateways: no necesitan base de datos ni servidor.
 *
 * Ejecutar:
 *   npm run test:consistency
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { IRoutineGateway } from "../src/application/gateways/routines/routine-gateway.js";
import type { IRoutineStructureGateway } from "../src/application/gateways/routines/routine-structure-gateway.js";
import {
    RoutineConsistencyService,
    type IRoutineConsistencyReport,
} from "../src/application/services/routines/routine-consistency-service.js";
import { RoutineConsistencyJob } from "../src/infrastructure/jobs/routine-consistency-job.js";

function createFakes(
    routineIds: readonly number[],
    structureIds: readonly number[],
) {
    const deleteCalls: number[][] = [];
    let storedStructureIds = [...structureIds];

    const routines = {
        listRoutineIds: async () => routineIds,
    } as unknown as IRoutineGateway;

    const structures = {
        listStructureRoutineIds: async () => [...storedStructureIds],
        deleteStructures: async (ids: readonly number[]) => {
            deleteCalls.push([...ids]);
            storedStructureIds = storedStructureIds.filter(
                (id) => !ids.includes(id),
            );
            return ids.length;
        },
    } as unknown as IRoutineStructureGateway;

    return {
        service: new RoutineConsistencyService(routines, structures),
        deleteCalls,
        currentStructureIds: () => [...storedStructureIds],
    };
}

describe("RoutineConsistencyService", () => {
    test("en modo diagnóstico informa huérfanas y faltantes sin borrar", async () => {
        const fakes = createFakes([1, 2, 3], [1, 2, 9, 10]);

        const report = await fakes.service.run({ deleteOrphans: false });

        assert.deepEqual(report.orphanStructureIds, [9, 10]);
        assert.deepEqual(report.missingStructureIds, [3]);
        assert.deepEqual(report.deletedStructureIds, []);
        assert.equal(report.consistent, false);
        assert.deepEqual(fakes.deleteCalls, []);
    });

    test("en modo reparación elimina solo las estructuras huérfanas", async () => {
        const fakes = createFakes([1, 2, 3], [1, 2, 9, 10]);

        const report = await fakes.service.run({ deleteOrphans: true });

        assert.deepEqual(fakes.deleteCalls, [[9, 10]]);
        assert.deepEqual(report.deletedStructureIds, [9, 10]);
        assert.deepEqual(fakes.currentStructureIds(), [1, 2]);
        // La rutina 3 sigue sin estructura: no se puede reconstruir y se reporta.
        assert.deepEqual(report.missingStructureIds, [3]);
        assert.equal(report.consistent, false);
    });

    test("no borra cuando ambas bases ya coinciden", async () => {
        const fakes = createFakes([1, 2, 3], [3, 2, 1]);

        const report = await fakes.service.run({ deleteOrphans: true });

        assert.deepEqual(report.orphanStructureIds, []);
        assert.deepEqual(report.missingStructureIds, []);
        assert.deepEqual(report.deletedStructureIds, []);
        assert.equal(report.consistent, true);
        assert.deepEqual(fakes.deleteCalls, []);
    });

    test("ordena y deduplica los identificadores reportados", async () => {
        const fakes = createFakes([3, 2, 3], [10, 9, 9]);

        const report = await fakes.service.run({ deleteOrphans: true });

        assert.deepEqual(report.orphanStructureIds, [9, 10]);
        assert.deepEqual(report.missingStructureIds, [2, 3]);
        assert.deepEqual(report.deletedStructureIds, [9, 10]);
    });
});

describe("RoutineConsistencyJob", () => {
    test("runOnce siempre reconcilia eliminando huérfanas y registra el resultado", async () => {
        const options: boolean[] = [];
        const expected: IRoutineConsistencyReport = {
            routinesInPostgres: 2,
            structuresInMongo: 3,
            orphanStructureIds: [99],
            missingStructureIds: [7],
            deletedStructureIds: [99],
            consistent: false,
        };
        const service = {
            run: async ({ deleteOrphans }: { deleteOrphans: boolean }) => {
                options.push(deleteOrphans);
                return expected;
            },
        } as unknown as RoutineConsistencyService;
        const messages: string[] = [];
        const job = new RoutineConsistencyJob(service, 0, {
            info: (message) => messages.push(message),
            error: (message) => messages.push(message),
        });

        const report = await job.runOnce();

        assert.deepEqual(options, [true]);
        assert.equal(report, expected);
        assert.ok(messages.some((message) => message.includes("huérfanas")));
        assert.ok(messages.some((message) => message.includes("sin estructura")));
    });
});
