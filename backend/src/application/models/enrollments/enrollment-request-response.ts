import type {
    EnrollmentRequestType,
    IEnrollmentRequest,
} from "../../../domain/entities/enrollments/enrollment-request.js";

export interface IEnrollmentRequestResponse {
    readonly id: number;
    readonly clientId: number;
    readonly clientName: string;
    readonly programId: number;
    readonly programName: string;
    readonly date: Date;
    readonly type: EnrollmentRequestType;
}

export function toEnrollmentRequestResponse(
    request: IEnrollmentRequest,
): IEnrollmentRequestResponse {
    return {
        id: request.id,
        clientId: request.clientId,
        clientName: request.clientName,
        programId: request.programId,
        programName: request.programName,
        date: request.date,
        type: request.type,
    };
}
