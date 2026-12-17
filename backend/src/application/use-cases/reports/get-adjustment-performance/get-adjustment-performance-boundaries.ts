import type { IAdjustmentPerformanceFilters } from "../../../../domain/entities/reports/adjustment-performance.js";
import type { IAdjustmentPerformanceSort } from "../../../../domain/entities/reports/adjustment-performance.js";
import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { IAdjustmentPerformanceResponse } from "../../../models/reports/adjustment-performance-response.js";

export interface IGetAdjustmentPerformanceRequest {
    readonly actor: IUserActor;
    readonly filters: IAdjustmentPerformanceFilters;
    readonly sort?: IAdjustmentPerformanceSort | undefined;
}

export interface IGetAdjustmentPerformanceInputBoundary {
    execute(
        request: IGetAdjustmentPerformanceRequest,
        output: IGetAdjustmentPerformanceOutputBoundary,
    ): Promise<void>;
}

export interface IGetAdjustmentPerformanceOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IAdjustmentPerformanceResponse): void;
}
