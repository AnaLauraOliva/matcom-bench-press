import type {
    IEnrollmentRequestFilters,
    IProgramEnrollmentRequestStatus,
} from "../../application/gateways/enrollment-request-gateway.js";
import type {
    EnrollmentRequestType,
    IEnrollmentRequest,
} from "../../domain/entities/enrollment-request.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";

export interface IEnrollmentRequestRecord
    extends Omit<IEnrollmentRequest, "id"> {
    readonly idRequest: number;
}

export interface IEnrollmentRequestDataSource {
    isActiveClient(idClient: number): Promise<boolean>;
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
