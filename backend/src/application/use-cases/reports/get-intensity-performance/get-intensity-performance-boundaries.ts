import type { IPerformanceFilters } from "../../../../domain/entities/reports/intensity-performance.js";
import type { IIntensityPerformanceSort } from "../../../../domain/entities/reports/intensity-performance.js";
import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { IIntensityPerformanceResponse } from "../../../models/reports/intensity-performance-response.js";

export interface IGetIntensityPerformanceRequest {
    readonly actor: IUserActor;
    readonly filters: IPerformanceFilters;
    readonly sort?: IIntensityPerformanceSort | undefined;
}

export interface IGetIntensityPerformanceInputBoundary {
    execute(
        request: IGetIntensityPerformanceRequest,
        output: IGetIntensityPerformanceOutputBoundary,
    ): Promise<void>;
}

export interface IGetIntensityPerformanceOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IIntensityPerformanceResponse): void;
}
