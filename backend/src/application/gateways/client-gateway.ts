import type {
    ClientGender,
    IClientProgramEnrollment,
    IClientSummary,
} from "../../domain/entities/client-summary.js";
import type { EnrollmentState } from "../../domain/entities/enrollment-state.js";
import type { MemberAccessScope } from "../../domain/policies/member-access-scope.js";

export const CLIENT_SORT_FIELDS = ["name", "age", "registerDate"] as const;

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
    ): Promise<IClientProgramEnrollment[]>;
    findEnrollment(clientId: number, programId: number): Promise<IClientProgramEnrollment | null>;
    updateEnrollmentState(
        clientId: number,
        programId: number,
        state: EnrollmentState,
    ): Promise<IClientProgramEnrollment>;
}
