/**
 * Pruebas unitarias de la aceptación de rutinas: una rutina sin estructura en
 * MongoDB no puede aprobarse.
 *
 * No necesitan base de datos ni servidor.
 *
 * Ejecutar:
 *   npm run test:accept:unit
 */

import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { ApplicationError } from "../src/application/errors/shared/application-errors.js";
import type {
    IRoutineGateway,
    IRoutineWithAccess,
} from "../src/application/gateways/routines/routine-gateway.js";
import type { IRoutineStructureGateway } from "../src/application/gateways/routines/routine-structure-gateway.js";
import type {
    IAcceptRoutineOutputBoundary,
    IAcceptRoutineResponse,
} from "../src/application/use-cases/validation/accept-routine/accept-routine-boundaries.js";
import { AcceptRoutineInteractor } from "../src/application/use-cases/validation/accept-routine/accept-routine-interactor.js";
import type { IRegisterRoutineValidationResult } from "../src/domain/entities/validation/routine-validation-result.js";
import type { IRoutineStructureData } from "../src/domain/entities/routines/routine-structure.js";
import type { IUserActor } from "../src/domain/entities/users/user-actor.js";
import { ValidationAccessPolicy } from "../src/domain/policies/validation/validation-access-policy.js";

const headTrainer: IUserActor = { idUser: 6, role: "HEAD_TRAINER" };
const ROUTINE_ID = 42;

function target(): IRoutineWithAccess {
    return {
        routine: {
            id: ROUTINE_ID,
            name: "Rutina pendiente",
            date: new Date("2026-12-10"),
            idCreator: 7,
            creatorName: "Iron Man",
            creatorSpecialty: "Fuerza",
            parameters: {
                strength: 1,
                cardio: 0,
                flexibility: 0,
                exercisesNumber: 1,
            },
            programNames: ["Hipertrofia inicial"],
            assignedClientsCount: 0,
            automaticGeneration: true,
            isDeleted: false,
            validation: {
                status: "Pendiente",
                validatorId: null,
                validatorName: null,
                date: null,
                observations: null,
            },
        },
        facts: {
            isAssigned: false,
            hasGenerationPermission: false,
            hasValidationPermission: true,
            hasValidationPermissionInAllPrograms: true,
        },
    };
}

class TestPresenter implements IAcceptRoutineOutputBoundary {
    response: IAcceptRoutineResponse | undefined;
    failure: ApplicationError | undefined;

    presentSuccess(response: IAcceptRoutineResponse): void {
        this.response = response;
    }

    presentFailure(error: ApplicationError): void {
        this.failure = error;
    }
}

function createInteractor(structure: IRoutineStructureData | null) {
    const validationCalls: boolean[] = [];
    const routines = {
        findByIdWithAccess: async () => target(),
        registerRoutineValidation: async (
            _routineId: number,
            _validatorId: number,
            approved: boolean,
        ): Promise<IRegisterRoutineValidationResult> => {
            validationCalls.push(approved);
            return {
                outcome: "validated",
                routine: {
                    id: ROUTINE_ID,
                    name: "Rutina pendiente",
                    validationDate: new Date("2026-12-11"),
                    validator: { id: 6, name: "Satoru Gojo" },
                    approved: true,
                    observations: "",
                },
            };
        },
    } as unknown as IRoutineGateway;

    const structures = {
        findStructureByRoutineId: async () => structure,
    } as unknown as IRoutineStructureGateway;

    return {
        interactor: new AcceptRoutineInteractor(
            routines,
            structures,
            new ValidationAccessPolicy(),
        ),
        validationCalls,
    };
}

describe("AcceptRoutineInteractor", () => {
    test("no aprueba una rutina sin estructura en MongoDB", async () => {
        const { interactor, validationCalls } = createInteractor(null);
        const presenter = new TestPresenter();

        await interactor.execute(
            { actor: headTrainer, routineId: ROUTINE_ID },
            presenter,
        );

        assert.equal(
            presenter.failure?.code,
            "ROUTINE_STRUCTURE_NOT_FOUND",
        );
        assert.equal(
            presenter.failure?.message,
            "La rutina no tiene estructura registrada y no puede aprobarse.",
        );
        assert.equal(presenter.response, undefined);
        assert.deepEqual(validationCalls, []);
    });

    test("aprueba la rutina cuando la estructura existe", async () => {
        const { interactor, validationCalls } = createInteractor({
            version: 1,
            blocks: [],
        });
        const presenter = new TestPresenter();

        await interactor.execute(
            { actor: headTrainer, routineId: ROUTINE_ID },
            presenter,
        );

        assert.equal(presenter.failure, undefined);
        assert.equal(presenter.response?.routine.id, ROUTINE_ID);
        assert.deepEqual(validationCalls, [true]);
    });
});
