import type { IAdjustmentPerformanceFilters } from "../../../domain/entities/adjustment-performance.js";
import type { IAdjustmentPerformanceSort } from "../../../domain/entities/adjustment-performance.js";
import type { IUserActor } from "../../../domain/entities/user-actor.js";
import type { IFailureOutputBoundary } from "../../boundaries/failure-output-boundary.js";
import type { IAdjustmentPerformanceResponse } from "../../models/adjustment-performance-response.js";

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
