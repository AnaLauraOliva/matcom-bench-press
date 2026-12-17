import type {
    AdjustmentRequestState,
    IAdjustmentRequest,
    IAdjustmentTrainerOption,
} from "../../../domain/entities/adjustments/adjustment-request.js";

export interface IAdjustmentRequestResponse {
    readonly id: number;
    readonly clientId: number;
    readonly clientName: string;
    readonly trainerId: number;
    readonly trainerName: string;
    readonly routineId: number;
    readonly routineName: string;
    readonly reason: string | null;
    readonly result: string | null;
    readonly state: AdjustmentRequestState;
    readonly date: Date;
    readonly resolvedAt: Date | null;
}

export interface IAdjustmentTrainerOptionResponse {
    readonly trainerId: number;
    readonly name: string;
    readonly specialty: string;
    readonly isHeadTrainer: boolean;
}

export function toAdjustmentRequestResponse(
    request: IAdjustmentRequest,
): IAdjustmentRequestResponse {
    return {
        id: request.id,
        clientId: request.clientId,
        clientName: request.clientName,
        trainerId: request.trainerId,
        trainerName: request.trainerName,
        routineId: request.routineId,
        routineName: request.routineName,
        reason: request.reason,
        result: request.result,
        state: request.state,
        date: request.date,
        resolvedAt: request.resolvedAt,
    };
}

export function toAdjustmentTrainerOptionResponse(
    trainer: IAdjustmentTrainerOption,
): IAdjustmentTrainerOptionResponse {
    return {
        trainerId: trainer.trainerId,
        name: trainer.name,
        specialty: trainer.specialty,
        isHeadTrainer: trainer.isHeadTrainer,
    };
}
