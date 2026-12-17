import type { Gender } from "../../../../domain/entities/users/gender.js";
import type { IFailureOutputBoundary } from "../../../boundaries/shared/failure-output-boundary.js";
import type { ITargetUserRequest } from "../../../models/users/target-user-request.js";
import type { UserDetailsResponse } from "../../../models/users/user-details-response.js";

// Campos editables. No incluye `role`: el rol no se cambia desde este caso de
// uso. Los campos específicos de rol se validan contra el rol actual del
// usuario objetivo.
export interface IUpdateUserData {
    readonly name?: string;
    readonly email?: string;
    readonly phone?: string;
    readonly password?: string;
    readonly age?: number;
    readonly gender?: Gender;
    readonly idLocation?: number;
    readonly specialty?: string;
}

export interface IUpdateUserRequest extends ITargetUserRequest {
    readonly changes: IUpdateUserData;
}

export interface IUpdateUserResponse {
    readonly user: UserDetailsResponse;
}

export interface IUpdateUserInputBoundary {
    execute(
        request: IUpdateUserRequest,
        output: IUpdateUserOutputBoundary,
    ): Promise<void>;
}

export interface IUpdateUserOutputBoundary extends IFailureOutputBoundary {
    presentSuccess(response: IUpdateUserResponse): void;
}
