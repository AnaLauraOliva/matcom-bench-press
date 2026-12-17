import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { ITargetUserRequest } from "../../../models/users/target-user-request.js";
import type { UserDetailsResponse } from "../../../models/users/user-details-response.js";

export interface IGetUserResponse {
    readonly user: UserDetailsResponse;
}

export interface IGetUserInputBoundary {
    execute(req: ITargetUserRequest, output: IGetUserOutputBoundary): Promise<void>;
}

export interface IGetUserOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IGetUserResponse): void;
}