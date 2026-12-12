import type { IAdjustmentRequestFilters } from "../../application/gateways/adjustment-request-gateway.js";
import type { AdjustmentRequestState } from "../../domain/entities/adjustment-request.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";

export interface IAdjustmentRequestRecord {
    readonly idRequest: number;
    readonly idClient: number;
    readonly clientName: string;
    readonly idTrainer: number;
    readonly trainerName: string;
    readonly idRoutine: number;
    readonly routineName: string;
    readonly reason: string | null;
    readonly result: string | null;
    readonly state: string;
    readonly date: Date;
    readonly resolvedAt: Date | null;
}

export interface IAdjustmentTrainerOptionRecord {
    readonly idTrainer: number;
    readonly name: string;
    readonly specialty: string;
    readonly isHeadTrainer: boolean;
}

export interface IAdjustmentRequestTargetRecord {
    readonly record: IAdjustmentRequestRecord;
    readonly attendsRoutineProgram: boolean;
    readonly clientIsActive: boolean;
}

export interface ITrainerRoutineEligibilityRecord {
    readonly active: boolean;
    readonly isHeadTrainer: boolean;
    readonly hasGenerationPermission: boolean;
    readonly hasValidationPermission: boolean;
}

export type UpdateAdjustmentRequestRecordOutcome =
    | { readonly outcome: "updated"; readonly record: IAdjustmentRequestRecord }
    | { readonly outcome: "not-found" }
    | { readonly outcome: "invalid-state" };

export interface IAdjustmentRequestDataSource {
    findEligibleTrainersForRoutine(
        idRoutine: number,
    ): Promise<readonly IAdjustmentTrainerOptionRecord[]>;

    findTrainerEligibilityForRoutine(
        idTrainer: number,
        idRoutine: number,
    ): Promise<ITrainerRoutineEligibilityRecord | null>;

    create(data: {
        readonly idClient: number;
        readonly idTrainer: number;
        readonly idRoutine: number;
        readonly reason: string | null;
        readonly date: Date;
    }): Promise<IAdjustmentRequestRecord | null>;

    findVisible(
        actor: IUserActor,
        filters: IAdjustmentRequestFilters,
    ): Promise<{
        readonly records: readonly IAdjustmentRequestRecord[];
        readonly total: number;
    }>;

    findByIdWithAccess(
        actor: IUserActor,
        idRequest: number,
    ): Promise<IAdjustmentRequestTargetRecord | null>;

    updateState(data: {
        readonly idRequest: number;
        readonly expectedStates: readonly AdjustmentRequestState[];
        readonly state: AdjustmentRequestState;
        readonly result?: string | null;
        readonly resolvedAt?: Date | null;
    }): Promise<UpdateAdjustmentRequestRecordOutcome>;

    applyAdjustment(data: {
        readonly idRequest: number;
        readonly expectedStates: readonly AdjustmentRequestState[];
        readonly idClient: number;
        readonly idOldRoutine: number;
        readonly idNewRoutine: number;
        readonly result: string;
        readonly resolvedAt: Date;
    }): Promise<UpdateAdjustmentRequestRecordOutcome>;
}
