import type {
    EnrollmentRequestType,
    IEnrollmentRequest,
} from "../../domain/entities/enrollment-request.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";

export interface IEnrollmentRequestDateFilter {
    // Primer instante del día solicitado (inclusive).
    readonly gte: Date;
    // Primer instante del día siguiente (exclusive).
    readonly lt: Date;
}

export interface IEnrollmentRequestFilters {
    readonly date?: IEnrollmentRequestDateFilter;
}

export interface IProgramEnrollmentRequestStatus {
    readonly active: boolean;
}

// Operaciones de persistencia de las solicitudes de inscripción a programas.
export interface IEnrollmentRequestGateway {
    isActiveClient(clientId: number): Promise<boolean>;
    findProgram(programId: number): Promise<IProgramEnrollmentRequestStatus | null>;
    exists(clientId: number, programId: number): Promise<boolean>;
    // Devuelve null si el par cliente-programa ya estaba registrado.
    create(
        clientId: number,
        programId: number,
        date: Date,
        type: EnrollmentRequestType,
    ): Promise<IEnrollmentRequest | null>;
    // Aplica la visibilidad del actor: cliente -> propias; entrenador/jefe -> programas que atiende; admin -> todas.
    findVisible(
        actor: IUserActor,
        filters: IEnrollmentRequestFilters,
    ): Promise<IEnrollmentRequest[]>;
    deleteById(requestId: number, actor: IUserActor): Promise<boolean>;
}
