/**
 * Pruebas unitarias de la política de acceso a rutinas.
 *
 * No necesitan base de datos ni servidor.
 *
 * Ejecutar:
 *   npm run test:policy
 *
 * Nota: usan el nombre actual del fact `isAssigned`.
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { IUserActor } from "../src/domain/entities/users/user-actor.js";
import {
    RoutineAccessPolicy,
    type IRoutineAccessFacts,
    type RoutineAccessScope,
} from "../src/domain/policies/routines/routine-access-policy.js";

const policy = new RoutineAccessPolicy();

const admin: IUserActor = { idUser: 1, role: "ADMIN" };
const client: IUserActor = { idUser: 9, role: "CLIENT" };
const trainer: IUserActor = { idUser: 7, role: "TRAINER" };
const headTrainer: IUserActor = { idUser: 6, role: "HEAD_TRAINER" };

function facts(
    overrides: Partial<IRoutineAccessFacts> = {},
): IRoutineAccessFacts {
    return {
        isAssigned: false,
        hasGenerationPermission: false,
        hasValidationPermission: false,
        hasValidationPermissionInAllPrograms: false,
        ...overrides,
    };
}

describe("RoutineAccessPolicy.scopeFor", () => {
    test("ADMIN obtiene el alcance total", () => {
        assert.deepEqual(policy.scopeFor(admin), { kind: "all" });
    });

    test("CLIENT obtiene solo sus rutinas asignadas", () => {
        assert.deepEqual(policy.scopeFor(client), {
            kind: "assigned",
            idClient: 9,
        });
    });

    test("TRAINER obtiene las rutinas de los programas donde genera", () => {
        assert.deepEqual(policy.scopeFor(trainer), {
            kind: "generation",
            idTrainer: 7,
        });
    });

    test("HEAD_TRAINER obtiene las rutinas donde genera o valida", () => {
        assert.deepEqual(policy.scopeFor(headTrainer), {
            kind: "any",
            idTrainer: 6,
        });
    });
});

describe("RoutineAccessPolicy.canAccess", () => {
    test("ADMIN accede siempre, incluso sin facts", () => {
        assert.equal(policy.canAccess(admin, facts()), true);
    });

    test("CLIENT accede si la rutina está asignada", () => {
        assert.equal(policy.canAccess(client, facts({ isAssigned: true })), true);
    });

    test("CLIENT no accede si la rutina no está asignada", () => {
        assert.equal(policy.canAccess(client, facts()), false);
    });

    test("CLIENT no accede por tener permiso de entrenador", () => {
        assert.equal(
            policy.canAccess(
                client,
                facts({
                    hasGenerationPermission: true,
                    hasValidationPermission: true,
                }),
            ),
            false,
        );
    });

    test("TRAINER accede con permiso de generar", () => {
        assert.equal(
            policy.canAccess(trainer, facts({ hasGenerationPermission: true })),
            true,
        );
    });

    test("TRAINER no accede solo con permiso de validar", () => {
        assert.equal(
            policy.canAccess(trainer, facts({ hasValidationPermission: true })),
            false,
        );
    });

    test("TRAINER no accede sin permisos", () => {
        assert.equal(policy.canAccess(trainer, facts()), false);
    });

    test("HEAD_TRAINER accede con permiso de generar", () => {
        assert.equal(
            policy.canAccess(
                headTrainer,
                facts({ hasGenerationPermission: true }),
            ),
            true,
        );
    });

    test("HEAD_TRAINER accede con permiso de validar", () => {
        assert.equal(
            policy.canAccess(
                headTrainer,
                facts({ hasValidationPermission: true }),
            ),
            true,
        );
    });

    test("HEAD_TRAINER no accede sin permisos", () => {
        assert.equal(policy.canAccess(headTrainer, facts()), false);
    });
});

describe("RoutineAccessScope", () => {
    test("el tipo exportado admite los cuatro alcances", () => {
        const scopes: RoutineAccessScope[] = [
            { kind: "all" },
            { kind: "assigned", idClient: 9 },
            { kind: "generation", idTrainer: 7 },
            { kind: "any", idTrainer: 6 },
        ];

        assert.equal(scopes.length, 4);
    });
});
