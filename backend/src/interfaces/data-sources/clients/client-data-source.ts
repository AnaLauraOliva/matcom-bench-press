import type {
    IClientEnrollmentSort,
    IClientFilters,
} from "../../../application/gateways/clients/client-gateway.js";
import type { ClientGender } from "../../../domain/entities/clients/client-summary.js";
import type { EnrollmentState } from "../../../domain/entities/enrollments/enrollment-state.js";
import type { MemberAccessScope } from "../../../domain/policies/shared/member-access-scope.js";

export interface IClientEnrollmentRecord {
    readonly idProgram: number;
    readonly state: string;
    readonly registrationDate: Date;
}
export interface IClientRecord {
    readonly idClient: number;
    readonly name: string;
    readonly email: string;
    readonly phone: string | null;
    readonly age: number;
    readonly gender: ClientGender;
    readonly idLocation: number;
    readonly locationName: string;
    readonly active: boolean;
    readonly registerDate: Date;
    // Inscripciones visibles según el alcance de quien consulta
    readonly enrollments: IClientEnrollmentRecord[];
}
export interface IClientProgramEnrollmentRecord extends IClientEnrollmentRecord {
    readonly programName: string;
    readonly programObjective: string;
    readonly programActive: boolean;
}
export interface IClientDataSource {
    findMany(scope: MemberAccessScope, filters: IClientFilters): Promise<{ records: IClientRecord[]; total: number }>;
    exists(idClient: number): Promise<boolean>;
    findEnrollments(idClient: number, scope: MemberAccessScope, state?: EnrollmentState, order?: IClientEnrollmentSort): Promise<IClientProgramEnrollmentRecord[]>;
    findEnrollment(idClient: number, idProgram: number): Promise<IClientProgramEnrollmentRecord | null>;
    updateEnrollmentState(idClient: number, idProgram: number, state: EnrollmentState): Promise<IClientProgramEnrollmentRecord>;
}
