import type {
    AdjustmentRequestState,
    AdjustmentRequestTargetState,
} from "../../entities/adjustments/adjustment-request.js";
import type { Role } from "../../entities/users/role.js";
import type { IUserActor } from "../../entities/users/user-actor.js";

export interface IAdjustmentRequestAccessTarget {
    readonly clientId: number;
    readonly trainerId: number;
}

export interface IAdjustmentTrainerEligibility {
    readonly active: boolean;
    readonly isHeadTrainer: boolean;
    readonly hasGenerationPermission: boolean;
    readonly hasValidationPermission: boolean;
}

// Reglas de negocio para la creación, consulta, cancelación y resolución de solicitudes de ajuste.
export class AdjustmentRequestPolicy {
    canCreate(role: Role): boolean {
        return role === "CLIENT";
    }

    canList(role: Role): boolean {
        return (
            role === "ADMIN" ||
            role === "TRAINER" ||
            role === "HEAD_TRAINER" ||
            role === "CLIENT"
        );
    }

    canView(actor: IUserActor, target: IAdjustmentRequestAccessTarget): boolean {
        switch (actor.role) {
            case "ADMIN":
                return true;
            case "CLIENT":
                return target.clientId === actor.idUser;
            case "TRAINER":
            case "HEAD_TRAINER":
                return target.trainerId === actor.idUser;
        }
    }

    canModifyState(
        actor: IUserActor,
        targetState: AdjustmentRequestTargetState,
        target: IAdjustmentRequestAccessTarget,
    ): boolean {
        if (targetState === "Cancelada") {
            return actor.role === "CLIENT" && target.clientId === actor.idUser;
        }

        switch (actor.role) {
            case "ADMIN":
                return true;
            case "CLIENT":
                return false;
            case "TRAINER":
            case "HEAD_TRAINER":
                return target.trainerId === actor.idUser;
        }
    }

    isValidTransition(
        from: AdjustmentRequestState,
        to: AdjustmentRequestTargetState,
    ): boolean {
        switch (from) {
            case "Pendiente":
                return (
                    to === "En revisión" ||
                    to === "Aplicado" ||
                    to === "Rechazado" ||
                    to === "Cancelada"
                );
            case "En revisión":
                return (
                    to === "Aplicado" ||
                    to === "Rechazado" ||
                    to === "Cancelada"
                );
            case "Aplicado":
            case "Rechazado":
            case "Cancelada":
                return false;
        }
    }

    isTrainerEligibleForRoutine(
        trainer: IAdjustmentTrainerEligibility,
    ): boolean {
        if (!trainer.active) return false;
        return (
            trainer.hasGenerationPermission ||
            (trainer.isHeadTrainer && trainer.hasValidationPermission)
        );
    }

    formatAppliedResult(oldRoutineId: number, newRoutineId: number): string {
        return `${oldRoutineId}->${newRoutineId}`;
    }
}
