import { ManualRoutinePolicy } from "../../../domain/policies/manual-routine-policy.js";
import {
    InsufficientMuscleCoverageError,
    InvalidRoutineDataError,
    RoutineGenerationForbiddenError,
} from "../../errors/application-errors.js";
import type { ExerciseGateway } from "../../gateways/exercise-gateway.js";
import type { IRoutineGateway } from "../../gateways/routine-gateway.js";
import type { IRoutineStructureGateway } from "../../gateways/routine-structure-gateway.js";
import { toRoutineDetailsResponse } from "../../models/routine-details-response.js";
import { buildManualRoutineStructure } from "../../services/manual-routine-structure.js";
import { loadManualRoutineSelection } from "../../services/manual-routine-selection.js";
import type {
    ICreateManualRoutineInputBoundary,
    ICreateManualRoutineOutputBoundary,
    ICreateManualRoutineRequest,
} from "./create-manual-routine-boundaries.js";

export class CreateManualRoutineInteractor
    implements ICreateManualRoutineInputBoundary
{
    constructor(
        private readonly routines: IRoutineGateway,
        private readonly routineStructures: IRoutineStructureGateway,
        private readonly exercises: ExerciseGateway,
        private readonly policy: ManualRoutinePolicy,
    ) {}

    async execute(
        request: ICreateManualRoutineRequest,
        output: ICreateManualRoutineOutputBoundary,
    ): Promise<void> {
        if (!this.policy.canGenerateRole(request.actor.role)) {
            output.presentFailure(
                new RoutineGenerationForbiddenError(
                    "Solo entrenadores o jefes de sala pueden generar rutinas.",
                ),
            );
            return;
        }

        const normalized = this.policy.normalizeInput(request.data);
        const problems = this.policy.validateInput(normalized);
        if (problems.length > 0) {
            output.presentFailure(new InvalidRoutineDataError(problems));
            return;
        }

        const selection = await loadManualRoutineSelection(
            request.actor.idUser,
            normalized,
            {
                routines: this.routines,
                exercises: this.exercises,
                policy: this.policy,
            },
        );
        if (!selection.ok) {
            output.presentFailure(selection.failure);
            return;
        }
        const { programs, selectedExercises, exercisesById } = selection;

        if (!normalized.force) {
            const failingProgram = this.policy
                .checkCoverage(programs, selectedExercises)
                .find((coverage) => !coverage.satisfied);
            if (failingProgram) {
                output.presentFailure(
                    new InsufficientMuscleCoverageError(
                        failingProgram.programName,
                        failingProgram.covered,
                        failingProgram.total,
                        failingProgram.required,
                    ),
                );
                return;
            }
        }

        const parameters = this.policy.computeParameters(selectedExercises);
        const structure = buildManualRoutineStructure(
            normalized.structure,
            exercisesById,
        );

        const created = await this.routines.create({
            name: normalized.name,
            creatorId: request.actor.idUser,
            parameters,
            programIds: normalized.programIds,
            exerciseIds: normalized.exerciseIds,
        }, false);

        try {
            await this.routineStructures.saveStructure(created.id, structure);
        } catch (error) {
            // Compensación: si MongoDB falla no deben quedar ni la rutina
            // relacional ni un documento documental a medio escribir.
            await Promise.allSettled([
                this.routines.deleteById(created.id),
                this.routineStructures.deleteStructure(created.id),
            ]);
            throw error;
        }

        output.presentSuccess({
            routine: toRoutineDetailsResponse(created, structure),
        });
    }
}

