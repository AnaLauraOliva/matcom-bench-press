import type { ApplicationError } from "../../errors/shared/application-errors.js";
export interface IFailureOutputBoundary {
    presentFailure(error: ApplicationError): void;
}