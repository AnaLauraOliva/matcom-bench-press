import { ManualRoutinePolicy } from "../../../domain/policies/manual-routine-policy.js";
import {
    InsufficientMuscleCoverageError,
    InvalidRoutineDataError,
    RoutineAccessDeniedError,
    RoutineAlreadyAcceptedError,
    RoutineGenerationForbiddenError,
    RoutineInactiveError,
    RoutineNotFoundError,
} from "../../errors/application-errors.js";
import type { ExerciseGateway } from "../../gateways/exercise-gateway.js";
import type { IRoutineGateway } from "../../gateways/routine-gateway.js";
import type { IRoutineStructureGateway } from "../../gateways/routine-structure-gateway.js";
import { toRoutineDetailsResponse } from "../../models/routine-details-response.js";
import { buildManualRoutineStructure } from "../../services/manual-routine-structure.js";
import { loadManualRoutineSelection } from "../../services/manual-routine-selection.js";
import type {
    IUpdateManualRoutineInputBoundary,
    IUpdateManualRoutineOutputBoundary,
    IUpdateManualRoutineRequest,
} from "./update-manual-routine-boundaries.js";

export class UpdateManualRoutineInteractor
    implements IUpdateManualRoutineInputBoundary
{
    constructor(
        private readonly routines: IRoutineGateway,
        private readonly routineStructures: IRoutineStructureGateway,
        private readonly exercises: ExerciseGateway,
        private readonly policy: ManualRoutinePolicy,
    ) {}

    async execute(
        request: IUpdateManualRoutineRequest,
        output: IUpdateManualRoutineOutputBoundary,
    ): Promise<void> {
        if (!this.policy.canGenerateRole(request.actor.role)) {
            output.presentFailure(
                new RoutineGenerationForbiddenError(
                    "Solo entrenadores o jefes de sala pueden modificar rutinas.",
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

        // Solo el creador puede modificar su rutina, aunque sea jefe de sala y
        // tenga permiso de generación en todos los programas.
        if (current.routine.idCreator !== request.actor.idUser) {
            output.presentFailure(
                new RoutineAccessDeniedError(),
            );
            return;
        }

        // Para modificar una rutina no basta con tener permiso en los programas
        // nuevos: también hay que poder generar en los programas actuales.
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
                new RoutineInactiveError("modificar"),
            );
            return;
        }

        // Solo las rutinas que aún no fueron aceptadas pueden modificarse. Las
        // rechazadas sí se pueden corregir; una aprobada ya no se toca.
        if (current.routine.validation.status === "Aprobada") {
            output.presentFailure(
                new RoutineAlreadyAcceptedError(),
            );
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

        // Se guarda la estructura anterior para restaurarla si falla MongoDB.
        const previousStructure =
            await this.routineStructures.findStructureByRoutineId(
                request.routineId,
            );

        const updated = await this.routines.update(request.routineId, {
            name: normalized.name,
            parameters,
            programIds: normalized.programIds,
            exerciseIds: normalized.exerciseIds,
        });

        try {
            await this.routineStructures.saveStructure(
                request.routineId,
                structure,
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
                    ? this.routineStructures.deleteStructure(request.routineId)
                    : this.routineStructures.saveStructure(
                          request.routineId,
                          previousStructure,
                      ),
            ]);
            throw error;
        }

        // La rutina rechazada vuelve a estar pendiente: se borra su fila de
        // Validar_Rutina y se registra el evento en el historial. Se hace
        // después de que ambas bases hayan guardado el cambio para que el
        // historial no registre una modificación que terminó en rollback.
        if (current.routine.validation.status === "Rechazada") {
            await this.routines.markModifiedRoutineAsPending(
                request.routineId,
                request.actor.idUser,
            );
        }

        output.presentSuccess({
            routine: toRoutineDetailsResponse(updated, structure),
        });
    }
}
