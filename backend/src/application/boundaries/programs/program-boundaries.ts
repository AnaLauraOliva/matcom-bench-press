import { IFailureOutputBoundary } from "../shared/failure-output-boundary.js";


// Puerto de salida genérico de los casos de uso de programas
export interface IProgramOutputBoundary<TResponse> extends IFailureOutputBoundary {
    presentSuccess(response: TResponse): void;
}

// Puerto de entrada genérico de los casos de uso de programas
export interface IProgramInputBoundary<TRequest, TResponse> {
    execute(
        request: TRequest,
        output: IProgramOutputBoundary<TResponse>,
    ): Promise<void>;
}
