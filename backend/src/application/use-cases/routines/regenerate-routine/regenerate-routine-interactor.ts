import { RoutineGenerationPolicy } from "../../../../domain/policies/routines/routine-generation-policy.js";
import { RoutineGenerator } from "../../../../domain/services/routines/routine-generator.js";
import {
    InsufficientExercisesError,
    InvalidRoutineDataError,
    ProgramNotFoundError,
    RoutineAccessDeniedError,
    RoutineAlreadyAcceptedError,
    RoutineGenerationForbiddenError,
    RoutineInactiveError,
    RoutineNotFoundError,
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
    IRegenerateRoutineInputBoundary,
    IRegenerateRoutineOutputBoundary,
    IRegenerateRoutineRequest,
} from "./regenerate-routine-boundaries.js";

// Vuelve a generar la estructura de una rutina existente con los mismos
// parámetros que la generación automática. Se comporta como una modificación:
// la rutina no puede estar aprobada y, si estaba rechazada, vuelve a quedar
// pendiente de validación.
export class RegenerateRoutineInteractor
    implements IRegenerateRoutineInputBoundary
{
    constructor(
        private readonly routines: IRoutineGateway,
        private readonly routineStructures: IRoutineStructureGateway,
        private readonly exercises: ExerciseGateway,
        private readonly muscleGroupChecker: MuscleGroupChecker,
        private readonly policy: RoutineGenerationPolicy,
        private readonly generator: RoutineGenerator,
    ) {}

    async execute(
        request: IRegenerateRoutineRequest,
        output: IRegenerateRoutineOutputBoundary,
    ): Promise<void> {
        if (!this.policy.canGenerateRole(request.actor.role)) {
            output.presentFailure(
                new RoutineGenerationForbiddenError(
                    "Solo entrenadores o jefes de sala pueden regenerar rutinas.",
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

        const current = await this.routines.findByIdForEdit(request.routineId);
        if (current === null) {
            output.presentFailure(new RoutineNotFoundError());
            return;
        }

        // Solo el creador puede regenerar su rutina, aunque sea jefe de sala y
        // tenga permiso de generación en todos los programas.
        if (current.routine.idCreator !== request.actor.idUser) {
            output.presentFailure(
                new RoutineAccessDeniedError(),
            );
            return;
        }

        // No basta con tener permiso en los programas nuevos: también hay que
        // poder generar en los programas que la rutina tiene actualmente.
        const currentPrograms = await this.routines.findProgramsForGeneration(
            request.actor.idUser,
            current.programIds,
        );
        const currentProgramIds = new Set(
            currentPrograms.map((program) => program.id),
        );
        const lostCurrentProgram = current.programIds.some(
            (id) => !currentProgramIds.has(id),
        );
        if (
            lostCurrentProgram ||
            !this.policy.hasPermissionForAllPrograms(currentPrograms)
        ) {
            output.presentFailure(
                new RoutineAccessDeniedError(),
            );
            return;
        }

        if (current.routine.isDeleted) {
            output.presentFailure(
                new RoutineInactiveError("regenerar"),
            );
            return;
        }

        // Una rutina aprobada ya no se regenera. Las rechazadas sí, y al
        // terminar vuelven a quedar pendientes.
        if (current.routine.validation.status === "Aprobada") {
            output.presentFailure(
                new RoutineAlreadyAcceptedError(),
            );
            return;
        }

        if (normalized.muscleGroupIds.length > 0) {
            const missingGroups = await this.muscleGroupChecker.findMissing(
                normalized.muscleGroupIds,
            );
            if (missingGroups.length > 0) {
                output.presentFailure(
                    new MuscleGroupNotFoundError(),
                );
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
                output.presentFailure(
                    new ExerciseNotFoundError(),
                );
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

        // Se guarda la estructura anterior para restaurarla si falla MongoDB.
        const previousStructure =
            await this.routineStructures.findStructureByRoutineId(
                request.routineId,
            );

        const updated = await this.routines.update(request.routineId, {
            name: generated.plan.name,
            parameters: generated.plan.parameters,
            programIds: normalized.programIds,
            exerciseIds: generated.plan.exerciseIds,
        });

        try {
            await this.routineStructures.saveStructure(
                request.routineId,
                generated.plan.structure,
            );
        } catch (error) {
            // Compensación entre ambas bases: se restaura la rutina relacional
            // y la estructura documental previa.
            await Promise.allSettled([
                this.routines.update(request.routineId, {
                    name: current.routine.name,
                    parameters: current.routine.parameters,
                    programIds: current.programIds,
                    exerciseIds: current.exerciseIds,
                }),
                previousStructure === null
                    ? this.routineStructures.deleteStructure(
                          request.routineId,
                      )
                    : this.routineStructures.saveStructure(
                          request.routineId,
                          previousStructure,
                      ),
            ]);
            throw error;
        }

        // La regeneración de una rutina rechazada la devuelve a pendiente.
        // Si ya estaba pendiente no se agrega otro evento al historial.
        let routineForResponse = updated;
        if (current.routine.validation.status === "Rechazada") {
            await this.routines.markModifiedRoutineAsPending(
                request.routineId,
                request.actor.idUser,
            );
            // El resumen se leyó antes de reiniciar la validación; la respuesta
            // debe reflejar el estado pendiente que acaba de quedar guardado.
            routineForResponse = {
                ...updated,
                validation: {
                    status: "Pendiente",
                    validatorId: null,
                    validatorName: null,
                    date: null,
                    observations: null,
                },
            };
        }

        output.presentSuccess({
            routine: toRoutineDetailsResponse(
                routineForResponse,
                generated.plan.structure,
            ),
        });
    }
}
