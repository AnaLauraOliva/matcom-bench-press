import type {
    ClientGender,
    IClientProgramEnrollment,
    IClientSummary,
} from "../../../domain/entities/clients/client-summary.js";
import type { EnrollmentState } from "../../../domain/entities/enrollments/enrollment-state.js";
import type { MemberAccessScope } from "../../../domain/policies/shared/member-access-scope.js";

export const CLIENT_SORT_FIELDS = ["name", "age", "registerDate"] as const;

// Campos por los que se puede ordenar la lista de programas de un cliente.
export const CLIENT_ENROLLMENT_SORT_FIELDS = [
    "programId",
    "programName",
    "programObjective",
    "programActive",
    "state",
    "registrationDate",
] as const;
export type ClientEnrollmentSortField =
    (typeof CLIENT_ENROLLMENT_SORT_FIELDS)[number];
export interface IClientEnrollmentSort {
    readonly sortBy?: ClientEnrollmentSortField | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
}

export interface IClientFilters {
    readonly search?: string | undefined;
    readonly locationId?: number | undefined;
    readonly programId?: number | undefined;
    // Estado de la inscripción (en el programa filtrado, o en cualquiera si no hay programId)
    readonly enrollmentState?: EnrollmentState | undefined;
    readonly gender?: ClientGender | undefined;
    readonly minAge?: number | undefined;
    readonly maxAge?: number | undefined;
    readonly active?: boolean | undefined;
    readonly sortBy?: (typeof CLIENT_SORT_FIELDS)[number] | undefined;
    readonly sortOrder?: "asc" | "desc" | undefined;
    readonly page: number;
    readonly limit: number;
}
export interface IClientPage {
    readonly items: IClientSummary[];
    readonly total: number;
}

// Contrato de lectura de clientes y de lectura/escritura de sus inscripciones
export interface IClientGateway {
    findManyByScope(scope: MemberAccessScope, filters: IClientFilters): Promise<IClientPage>;
    // true si el cliente existe y su cuenta no fue eliminada
    exists(clientId: number): Promise<boolean>;
    findEnrollments(
        clientId: number,
        scope: MemberAccessScope,
        state?: EnrollmentState,
        order?: IClientEnrollmentSort,
    ): Promise<IClientProgramEnrollment[]>;
    findEnrollment(clientId: number, programId: number): Promise<IClientProgramEnrollment | null>;
    updateEnrollmentState(
        clientId: number,
        programId: number,
        state: EnrollmentState,
    ): Promise<IClientProgramEnrollment>;
}
