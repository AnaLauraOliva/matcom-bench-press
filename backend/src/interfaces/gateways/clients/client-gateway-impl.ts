import type {
    IClientEnrollmentSort,
    IClientFilters,
    IClientGateway,
    IClientPage,
} from "../../../application/gateways/clients/client-gateway.js";
import type { IClientProgramEnrollment, IClientSummary } from "../../../domain/entities/clients/client-summary.js";
import type { EnrollmentState } from "../../../domain/entities/enrollments/enrollment-state.js";
import type { MemberAccessScope } from "../../../domain/policies/shared/member-access-scope.js";
import type {
    IClientDataSource,
    IClientProgramEnrollmentRecord,
    IClientRecord,
} from "../../data-sources/clients/client-data-source.js";

function toClientSummary(record: IClientRecord, programId: number | undefined): IClientSummary {
    const filtered =
        programId === undefined ? undefined : record.enrollments.find((e) => e.idProgram === programId);
    return {
        clientId: record.idClient,
        name: record.name,
        email: record.email,
        phone: record.phone,
        age: record.age,
        gender: record.gender,
        location: { locationId: record.idLocation, name: record.locationName },
        active: record.active,
        registerDate: record.registerDate,
        enrolledProgramsCount: record.enrollments.length,
        activeProgramsCount: record.enrollments.filter((e) => e.state === "Activo").length,
        enrollment: filtered
            ? { programId: filtered.idProgram, state: filtered.state, registrationDate: filtered.registrationDate }
            : null,
    };
}
function toProgramEnrollment(r: IClientProgramEnrollmentRecord): IClientProgramEnrollment {
    return {
        programId: r.idProgram,
        programName: r.programName,
        programObjective: r.programObjective,
        programActive: r.programActive,
        state: r.state,
        registrationDate: r.registrationDate,
    };
}

// Implementación del contrato de clientes e inscripciones sobre su fuente de datos
export class ClientGatewayImpl implements IClientGateway {
    constructor(private readonly dataSource: IClientDataSource) {}
    async findManyByScope(scope: MemberAccessScope, filters: IClientFilters): Promise<IClientPage> {
        const { records, total } = await this.dataSource.findMany(scope, filters);
        return { items: records.map((r) => toClientSummary(r, filters.programId)), total };
    }
    exists(clientId: number): Promise<boolean> {
        return this.dataSource.exists(clientId);
    }
    async findEnrollments(
        clientId: number,
        scope: MemberAccessScope,
        state?: EnrollmentState,
        order?: IClientEnrollmentSort,
    ): Promise<IClientProgramEnrollment[]> {
        return (
            await this.dataSource.findEnrollments(
                clientId,
                scope,
                state,
                order,
            )
        ).map(toProgramEnrollment);
    }
    async findEnrollment(clientId: number, programId: number): Promise<IClientProgramEnrollment | null> {
        const record = await this.dataSource.findEnrollment(clientId, programId);
        return record ? toProgramEnrollment(record) : null;
    }
    async updateEnrollmentState(
        clientId: number,
        programId: number,
        state: EnrollmentState,
    ): Promise<IClientProgramEnrollment> {
        return toProgramEnrollment(await this.dataSource.updateEnrollmentState(clientId, programId, state));
    }
}
