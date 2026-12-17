import type { RoutineAccessPolicy } from "../../../../domain/policies/routines/routine-access-policy.js";
import {
    RoutineDeleteAccessDeniedError,
    RoutineInactiveError,
    RoutineInUseError,
    RoutineNotFoundError,
} from "../../../errors/shared/application-errors.js";
import type { IRoutineGateway } from "../../../gateways/routines/routine-gateway.js";
import type { IRoutineStructureGateway } from "../../../gateways/routines/routine-structure-gateway.js";
import type {
    DeleteRoutineInputBoundary,
    DeleteRoutineOutputBoundary,
    DeleteRoutineRequest,
} from "./delete-routine-boundaries.js";

export class DeleteRoutineInteractor implements DeleteRoutineInputBoundary {
    constructor(
        private readonly routines: IRoutineGateway,
        private readonly routineStructures: IRoutineStructureGateway,
        private readonly policy: RoutineAccessPolicy,
    ) {}

    async execute(
        { actor, routineId }: DeleteRoutineRequest,
        output: DeleteRoutineOutputBoundary,
    ): Promise<void> {
        const target = await this.routines.findByIdWithAccess(actor, routineId);
        if (target === null) {
            output.presentFailure(new RoutineNotFoundError());
            return;
        }

        if (!this.policy.canDelete(actor, target.routine, target.facts)) {
            output.presentFailure(new RoutineDeleteAccessDeniedError());
            return;
        }

        // Una rutina eliminada lógicamente ya fue retirada y no puede reactivarse;
        // volver a eliminarla no es una operación válida.
        if (target.routine.isDeleted) {
            output.presentFailure(new RoutineInactiveError("eliminar"));
            return;
        }

        // Las rutinas aprobadas no se borran físicamente: se marcan con
        // isDeleted para conservar el progreso y el historial de los clientes.
        // Su estructura de MongoDB se conserva como documento vacío, sin
        // bloques ni ejercicios.
        if (target.routine.validation.status === "Aprobada") {
            await this.routines.deactivateById(routineId);
            try {
                await this.routineStructures.clearStructure(routineId);
            } catch {
                // La baja lógica ya se completó; el vaciado documental no debe
                // impedir la respuesta correcta.
            }
            output.presentSuccess();
            return;
        }

        // Las rutinas pendientes o rechazadas se borran físicamente. Por
        // seguridad no se borra ninguna que conserve una asignación activa.
        if (await this.routines.hasActiveAssignment(routineId)) {
            output.presentFailure(new RoutineInUseError());
            return;
        }

        await this.routines.deleteById(routineId);

        // La rutina ya no existe en PostgreSQL. Si falla el borrado del
        // documento, la reconciliación periódica lo elimina como huérfano.
        try {
            await this.routineStructures.deleteStructure(routineId);
        } catch {
            // Se conserva el éxito de la eliminación relacional.
        }

        output.presentSuccess();
    }
}
