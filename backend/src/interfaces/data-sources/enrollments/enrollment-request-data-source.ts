import type {
    IEnrollmentRequestFilters,
    IProgramEnrollmentRequestStatus,
} from "../../../application/gateways/enrollments/enrollment-request-gateway.js";
import type {
    EnrollmentRequestType,
    IEnrollmentRequest,
} from "../../../domain/entities/enrollments/enrollment-request.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import type { IRequestOption } from "../../../application/models/enrollments/request-option-response.js";

export interface IEnrollmentRequestRecord
    extends Omit<IEnrollmentRequest, "id"> {
    readonly idRequest: number;
}

export interface IEnrollmentRequestDataSource {
    isActiveClient(idClient: number): Promise<boolean>;
    findActivePrograms(): Promise<readonly IRequestOption[]>;
    findProgram(idProgram: number): Promise<IProgramEnrollmentRequestStatus | null>;
    exists(idClient: number, idProgram: number): Promise<boolean>;
    create(
        idClient: number,
        idProgram: number,
        date: Date,
        type: EnrollmentRequestType,
    ): Promise<IEnrollmentRequestRecord | null>;
    findVisible(
        actor: IUserActor,
        filters: IEnrollmentRequestFilters,
    ): Promise<IEnrollmentRequestRecord[]>;
    deleteById(idRequest: number, actor: IUserActor): Promise<boolean>;
}
