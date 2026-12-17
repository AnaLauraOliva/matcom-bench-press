/**
 * Pruebas unitarias del filtro de asignación del listado de rutinas por
 * programa.
 *
 * No necesitan base de datos ni servidor.
 *
 * Ejecutar:
 *   npm run test:program-routines
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { ApplicationError } from "../src/application/errors/shared/application-errors.js";
import type {
    IListRoutinesPage,
    IRoutineFilters,
    IRoutineGateway,
    IRoutinePagination,
} from "../src/application/gateways/routines/routine-gateway.js";
import type {
    IProgramGateway,
    IProgramWithAccess,
} from "../src/application/gateways/programs/program-gateway.js";
import type {
    IProgramRoutinesOutputBoundary,
    IProgramRoutinesResponse,
} from "../src/application/use-cases/programs/list-program-routines/list-program-routines-boundaries.js";
import { ListProgramRoutinesInteractor } from "../src/application/use-cases/programs/list-program-routines/list-program-routines-interactor.js";
import { ProgramAccessChecker } from "../src/application/services/programs/program-access-checker.js";
import type { PrismaClient } from "../src/infrastructure/database/prisma/prisma-client.js";
import { PrismaRoutineDataSource } from "../src/infrastructure/database/prisma/routines/prisma-routine-data-source.js";
import type { ITrainingProgram } from "../src/domain/entities/programs/training-program.js";
import type { IUserActor } from "../src/domain/entities/users/user-actor.js";
import { ProgramAccessPolicy } from "../src/domain/policies/programs/program-access-policy.js";

const client: IUserActor = { idUser: 9, role: "CLIENT" };
const trainer: IUserActor = { idUser: 7, role: "TRAINER" };
const headTrainer: IUserActor = { idUser: 6, role: "HEAD_TRAINER" };
const admin: IUserActor = { idUser: 1, role: "ADMIN" };

const program: ITrainingProgram = {
    programId: 2,
    name: "Resistencia general",
    active: true,
    objective: "Mejorar la resistencia",
    description: "Programa de prueba",
    routineCount: 2,
    enrolledClientsCount: 2,
    attends: false,
};

// El acceso al programa no debe variar por el filtro: el cliente ya puede
// consultar sus rutinas.
class FakePrograms implements IProgramGateway {
    async findMany(): Promise<never> {
        throw new Error("No se usa en estas pruebas");
    }
    async findByIdWithAccess(): Promise<IProgramWithAccess> {
        return {
            program,
            facts: {
                hasGenerationPermission: true,
                hasValidationPermission: true,
            },
        };
    }
}

class FakeRoutines {
    lastFilters: IRoutineFilters | undefined;
    async findManyByProgram(
        _programId: number,
        filters: IRoutineFilters,
        _pagination: IRoutinePagination,
    ): Promise<IListRoutinesPage> {
        this.lastFilters = filters;
        return { routines: [], total: 0 };
    }
}

function createInteractor() {
    const programs = new FakePrograms();
    const routines = new FakeRoutines();
    const accessChecker = new ProgramAccessChecker(
        programs,
        new ProgramAccessPolicy(),
    );
    const interactor = new ListProgramRoutinesInteractor(
        accessChecker,
        routines as unknown as IRoutineGateway,
    );
    return { interactor, routines };
}

class FakeOutput implements IProgramRoutinesOutputBoundary {
    response: IProgramRoutinesResponse | undefined;
    failure: ApplicationError | undefined;
    presentSuccess(response: IProgramRoutinesResponse): void {
        this.response = response;
    }
    presentFailure(error: ApplicationError): void {
        this.failure = error;
    }
}

async function run(
    actor: IUserActor,
    filters: IRoutineFilters = {},
): Promise<{ output: FakeOutput; filters: IRoutineFilters | undefined }> {
    const { interactor, routines } = createInteractor();
    const output = new FakeOutput();
    await interactor.execute(
        { actor, programId: 2, filters, page: 1, limit: 20 },
        output,
    );
    return { output, filters: routines.lastFilters };
}

describe("ListProgramRoutinesInteractor y el filtro assignment", () => {
    test("un cliente ve por defecto solo sus rutinas asignadas", async () => {
        const { output, filters } = await run(client);

        assert.equal(output.failure, undefined);
        assert.equal(filters?.assignment, "assigned");
        assert.equal(filters?.assignmentClientId, 9);
        assert.equal(filters?.assignedClientId, undefined);
    });

    test("assignment=all muestra todas las rutinas del programa", async () => {
        const { output, filters } = await run(client, { assignment: "all" });

        assert.equal(output.failure, undefined);
        assert.equal(filters?.assignment, "all");
        assert.equal(filters?.assignmentClientId, undefined);
    });

    test("assignment=not_assigned muestra las no asignadas al cliente", async () => {
        const { output, filters } = await run(client, {
            assignment: "not_assigned",
        });

        assert.equal(output.failure, undefined);
        assert.equal(filters?.assignment, "not_assigned");
        assert.equal(filters?.assignmentClientId, 9);
    });

    test("un cliente no puede consultar las asignaciones de otro cliente", async () => {
        const { filters } = await run(client, {
            assignedClientId: 10,
        });

        assert.equal(filters?.assignedClientId, undefined);
        assert.equal(filters?.assignmentClientId, 9);
    });

    test("el cliente puede consultar el programa aunque no lo atienda", async () => {
        const { output } = await run(client);

        assert.equal(output.failure, undefined);
        assert.equal(output.response?.program.programId, 2);
    });

    test("el filtro assignment no afecta a los entrenadores", async () => {
        const { filters } = await run(trainer, {
            assignment: "not_assigned",
            assignedClientId: 10,
        });

        assert.equal(filters?.assignment, undefined);
        assert.equal(filters?.assignmentClientId, undefined);
        assert.equal(filters?.assignedClientId, 10);
    });

    test("el filtro assignment no afecta al jefe de sala ni al admin", async () => {
        for (const actor of [headTrainer, admin]) {
            const { output, filters } = await run(actor, {
                assignment: "all",
            });
            assert.equal(output.failure, undefined);
            assert.equal(filters?.assignment, undefined);
            assert.equal(filters?.assignmentClientId, undefined);
        }
    });
});

function routineDataSource() {
    let lastWhere: any;
    const prisma = {
        routine: {
            findMany: async (args: { where: unknown }) => {
                lastWhere = args.where;
                return [];
            },
            count: async (args: { where: unknown }) => {
                lastWhere = args.where;
                return 0;
            },
        },
    };
    return {
        dataSource: new PrismaRoutineDataSource(
            prisma as unknown as PrismaClient,
        ),
        where: () => lastWhere,
    };
}

async function programWhere(filters: IRoutineFilters): Promise<any> {
    const { dataSource, where } = routineDataSource();
    await dataSource.findManyByProgram(2, filters, { page: 1, limit: 20 });
    return where();
}

describe("PrismaRoutineDataSource y el filtro assignment", () => {
    test("assigned exige una asignación del cliente", async () => {
        const where = await programWhere({
            assignment: "assigned",
            assignmentClientId: 9,
        });

        assert.deepEqual(where.AND[1], {
            assignedRoutines: { some: { idClient: 9 } },
        });
    });

    test("not_assigned exige que el cliente no tenga la rutina", async () => {
        const where = await programWhere({
            assignment: "not_assigned",
            assignmentClientId: 9,
        });

        assert.deepEqual(where.AND[1], {
            assignedRoutines: { none: { idClient: 9 } },
        });
    });

    test("all no añade condiciones de asignación", async () => {
        const where = await programWhere({ assignment: "all" });

        assert.equal(where.AND.length, 1);
    });

    test("sin assignment no añade condiciones de asignación", async () => {
        const where = await programWhere({});

        assert.equal(where.AND.length, 1);
    });
});
