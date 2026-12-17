import type {
    IRoutinePerformanceFilters,
    IRoutinePerformanceSort,
} from "../../../../domain/entities/reports/routine-performance.js";
import type { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { IRoutinePerformanceResponse } from "../../../models/reports/routine-performance-response.js";

/** Solicitud del reporte de desempeño de clientes en rutinas por intensidad. */
export interface IGetRoutinePerformanceRequest {
    readonly actor: IUserActor;
    readonly filters: IRoutinePerformanceFilters;
    readonly sort?: IRoutinePerformanceSort | undefined;
}

export type IGetRoutinePerformanceResponse = IRoutinePerformanceResponse;

export interface IGetRoutinePerformanceInputBoundary {
    execute(
        request: IGetRoutinePerformanceRequest,
        output: IGetRoutinePerformanceOutputBoundary,
    ): Promise<void>;
}

export interface IGetRoutinePerformanceOutputBoundary
    extends IFailureOutputBoundary {
    presentSuccess(response: IGetRoutinePerformanceResponse): void;
}
