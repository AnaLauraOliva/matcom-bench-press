import type {
    EnrollmentRequestType,
    IEnrollmentRequest,
} from "../../../domain/entities/enrollments/enrollment-request.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import type { IRequestOption } from "../../models/enrollments/request-option-response.js";

export const ENROLLMENT_REQUEST_SORT_FIELDS = [
    "id",
    "clientName",
    "programName",
    "date",
    "type",
] as const;
export type EnrollmentRequestSortField =
    (typeof ENROLLMENT_REQUEST_SORT_FIELDS)[number];

export interface IEnrollmentRequestDateFilter {
    // Primer instante del día solicitado (inclusive).
    readonly gte: Date;
    // Primer instante del día siguiente (exclusive).
    readonly lt: Date;
}

export interface IEnrollmentRequestDateRangeFilter {
    // Primer instante del rango (inclusive). Si falta, no hay cota inferior.
    readonly from?: Date;
    // Primer instante del día siguiente al último incluido (exclusive).
    readonly to?: Date;
}

export interface IEnrollmentRequestFilters {
    // Texto libre sobre los campos de nombre (cliente y programa).
    readonly search?: string | undefined;
    readonly type?: EnrollmentRequestType | undefined;
    // Filtro por un día concreto (compatibilidad con la versión anterior).
    readonly date?: IEnrollmentRequestDateFilter | undefined;
    // Rango de fechas; `to` es exclusivo (inicio del día siguiente).
    readonly dateRange?: IEnrollmentRequestDateRangeFilter | undefined;
    readonly sortBy?: EnrollmentRequestSortField | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
}

export interface IProgramEnrollmentRequestStatus {
    readonly active: boolean;
}

// Operaciones de persistencia de las solicitudes de inscripción a programas.
export interface IEnrollmentRequestGateway {
    isActiveClient(clientId: number): Promise<boolean>;
    // Programas activos que un cliente puede elegir al solicitar una inscripción.
    findActivePrograms(): Promise<readonly IRequestOption[]>;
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
