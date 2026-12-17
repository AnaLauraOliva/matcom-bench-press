import { RoutineGenerationPolicy } from "../../../../domain/policies/routines/routine-generation-policy.js";
import { RoutineGenerator } from "../../../../domain/services/routines/routine-generator.js";
import {
    InsufficientExercisesError,
    InvalidRoutineDataError,
    ProgramNotFoundError,
    RoutineGenerationForbiddenError,
} from "../../../errors/shared/application-errors.js";
import {
    ExerciseNotFoundError,
    MuscleGroupNotFoundError,
} from "../../../errors/exercises/exercise-errors.js";
import { InactiveProgramError } from "../../../errors/programs/program-errors.js";
import type { ExerciseGateway } from "../../../gateways/exercises/exercise-gateway.js";
import type { IRoutineGateway } from "../../../gateways/routines/routine-gateway.js";
import type { IRoutineStructureGateway } from "../../../gateways/routines/routine-structure-gateway.js";
import { toRoutineDetailsResponse } from "../../../models/routines/routine-details-response.js";
import { MuscleGroupChecker } from "../../../services/exercises/muscle-group-checker.js";
import type {
    IGenerateRoutineInputBoundary,
    IGenerateRoutineOutputBoundary,
    IGenerateRoutineRequest,
} from "./generate-routine-boundaries.js";

export class GenerateRoutineInteractor implements IGenerateRoutineInputBoundary {
    constructor(
        private readonly routines: IRoutineGateway,
        private readonly routineStructures: IRoutineStructureGateway,
        private readonly exercises: ExerciseGateway,
        private readonly muscleGroupChecker: MuscleGroupChecker,
        private readonly policy: RoutineGenerationPolicy,
        private readonly generator: RoutineGenerator,
    ) {}

    async execute(
        request: IGenerateRoutineRequest,
        output: IGenerateRoutineOutputBoundary,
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

        if (normalized.muscleGroupIds.length > 0) {
            const missingGroups = await this.muscleGroupChecker.findMissing(
                normalized.muscleGroupIds,
            );
            if (missingGroups.length > 0) {
                output.presentFailure(new MuscleGroupNotFoundError());
                return;
            }
        }

        const programs = await this.routines.findProgramsForGeneration(
            request.actor.idUser,
            normalized.programIds,
        );
        const foundProgramIds = new Set(programs.map((program) => program.id));
        const missingProgramId = normalized.programIds.find(
            (id) => !foundProgramIds.has(id),
        );
        if (missingProgramId !== undefined) {
            output.presentFailure(new ProgramNotFoundError());
            return;
        }

        const inactiveProgram = programs.find((program) => !program.active);
        if (inactiveProgram) {
            output.presentFailure(new InactiveProgramError());
            return;
        }

        if (!this.policy.hasPermissionForAllPrograms(programs)) {
            output.presentFailure(new RoutineGenerationForbiddenError());
            return;
        }

        const bankExercises = await this.exercises.findAll();
        if (normalized.preferredExerciseIds.length > 0) {
            const bankIds = new Set(bankExercises.map((exercise) => exercise.id));
            const missingExerciseId = normalized.preferredExerciseIds.find(
                (id) => !bankIds.has(id),
            );
            if (missingExerciseId !== undefined) {
                output.presentFailure(new ExerciseNotFoundError());
                return;
            }
        }

        const generated = this.generator.generate({
            input: normalized,
            programs,
            bankExercises,
        });
        if (!generated.ok) {
            output.presentFailure(
                generated.reason === "too-many-preferred-exercises"
                    ? new InvalidRoutineDataError([
                          `La cantidad de ejercicios (${generated.requested}) no puede ser menor que los ejercicios seleccionados (${generated.preferred}).`,
                      ])
                    : new InsufficientExercisesError(
                          generated.available,
                          generated.requested,
                      ),
            );
            return;
        }

        const created = await this.routines.create({
            name: generated.plan.name,
            creatorId: request.actor.idUser,
            parameters: generated.plan.parameters,
            programIds: normalized.programIds,
            exerciseIds: generated.plan.exerciseIds,
        }, true);

        try {
            await this.routineStructures.saveStructure(
                created.id,
                generated.plan.structure,
            );
        } catch (error) {
            await this.routines.deleteById(created.id).catch(() => undefined);
            throw error;
        }

        output.presentSuccess({
            routine: toRoutineDetailsResponse(created, generated.plan.structure),
        });
    }
}
