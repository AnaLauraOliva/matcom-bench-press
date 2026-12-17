import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { ITargetUserRequest } from "../../../models/users/target-user-request.js";
export interface IDeactivateUserInputBoundary {
    execute(
        req: ITargetUserRequest,
        output: IDeactivateUserOutputBoundary,
    ): Promise<void>;
}
export interface IDeactivateUserOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(): void;
}
