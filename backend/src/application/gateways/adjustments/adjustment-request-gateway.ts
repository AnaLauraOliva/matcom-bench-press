import type {
    AdjustmentRequestState,
    AdjustmentRequestTargetState,
    IAdjustmentRequest,
    IAdjustmentTrainerOption,
} from "../../../domain/entities/adjustments/adjustment-request.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";

export const ADJUSTMENT_REQUEST_SORT_FIELDS = [
    "id",
    "clientName",
    "trainerName",
    "routineName",
    "reason",
    "result",
    "state",
    "date",
    "resolvedAt",
] as const;
export type AdjustmentRequestSortField =
    (typeof ADJUSTMENT_REQUEST_SORT_FIELDS)[number];

export interface IAdjustmentRequestFilters {
    readonly state?: AdjustmentRequestState;
    readonly routineId?: number;
    readonly clientId?: number;
    readonly trainerId?: number;
    readonly dateFrom?: Date;
    readonly dateTo?: Date;
    readonly sortBy?: AdjustmentRequestSortField | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
    readonly page: number;
    readonly limit: number;
}

export interface IAdjustmentRequestPage {
    readonly items: readonly IAdjustmentRequest[];
    readonly total: number;
}

export interface IAdjustmentRequestTarget {
    readonly request: IAdjustmentRequest;
    readonly clientIsActive: boolean;
}

export interface ITrainerRoutineEligibility {
    readonly active: boolean;
    readonly isHeadTrainer: boolean;
    readonly hasGenerationPermission: boolean;
    readonly hasValidationPermission: boolean;
}

export interface INewAdjustmentRequestData {
    readonly clientId: number;
    readonly trainerId: number;
    readonly routineId: number;
    readonly reason: string | null;
    readonly date: Date;
}

export type CreateAdjustmentRequestResult =
    | { readonly outcome: "created"; readonly request: IAdjustmentRequest }
    | { readonly outcome: "already-open" };

export type UpdateAdjustmentRequestResult =
    | { readonly outcome: "updated"; readonly request: IAdjustmentRequest }
    | { readonly outcome: "not-found" }
    | { readonly outcome: "invalid-state" };

export interface IAdjustmentRequestGateway {
    findEligibleTrainersForRoutine(
        routineId: number,
    ): Promise<readonly IAdjustmentTrainerOption[]>;

    findTrainerEligibilityForRoutine(
        trainerId: number,
        routineId: number,
    ): Promise<ITrainerRoutineEligibility | null>;

    create(
        data: INewAdjustmentRequestData,
    ): Promise<CreateAdjustmentRequestResult>;

    findVisible(
        actor: IUserActor,
        filters: IAdjustmentRequestFilters,
    ): Promise<IAdjustmentRequestPage>;

    findByIdWithAccess(
        actor: IUserActor,
        requestId: number,
    ): Promise<IAdjustmentRequestTarget | null>;

    updateState(data: {
        readonly requestId: number;
        readonly expectedStates: readonly AdjustmentRequestState[];
        readonly state: Exclude<AdjustmentRequestTargetState, "Aplicado">;
        readonly result?: string | null;
        readonly resolvedAt?: Date | null;
    }): Promise<UpdateAdjustmentRequestResult>;

    applyAdjustment(data: {
        readonly requestId: number;
        readonly expectedStates: readonly AdjustmentRequestState[];
        readonly clientId: number;
        readonly oldRoutineId: number;
        readonly newRoutineId: number;
        readonly result: string;
        readonly resolvedAt: Date;
    }): Promise<UpdateAdjustmentRequestResult>;
}
