import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { IAdjustmentRequestFilters } from "../../../gateways/adjustments/adjustment-request-gateway.js";
import type { IAdjustmentRequestResponse } from "../../../models/adjustments/adjustment-request-response.js";

export interface IListAdjustmentRequestsInput {
    readonly actor: IUserActor;
    readonly filters: IAdjustmentRequestFilters;
}

export interface IListAdjustmentRequestsResponse {
    readonly items: readonly IAdjustmentRequestResponse[];
    readonly page: number;
    readonly limit: number;
    readonly total: number;
    readonly totalPages: number;
}

export interface IListAdjustmentRequestsInputBoundary {
    execute(
        request: IListAdjustmentRequestsInput,
        output: IListAdjustmentRequestsOutputBoundary,
    ): Promise<void>;
}

export interface IListAdjustmentRequestsOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IListAdjustmentRequestsResponse): void;
}
