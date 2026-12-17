import type {
    IEnrollmentRequestFilters,
    IEnrollmentRequestGateway,
    IProgramEnrollmentRequestStatus,
} from "../../../application/gateways/enrollments/enrollment-request-gateway.js";
import type {
    EnrollmentRequestType,
    IEnrollmentRequest,
} from "../../../domain/entities/enrollments/enrollment-request.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import type { IRequestOption } from "../../../application/models/enrollments/request-option-response.js";
import type {
    IEnrollmentRequestDataSource,
    IEnrollmentRequestRecord,
} from "../../data-sources/enrollments/enrollment-request-data-source.js";

const toEnrollmentRequest = (
    record: IEnrollmentRequestRecord,
): IEnrollmentRequest => ({
    id: record.idRequest,
    clientId: record.clientId,
    clientName: record.clientName,
    programId: record.programId,
    programName: record.programName,
    date: record.date,
    type: record.type,
});

// Adapta el data source de solicitudes de inscripción a las entidades de dominio.
export class EnrollmentRequestGatewayImpl implements IEnrollmentRequestGateway {
    constructor(private readonly dataSource: IEnrollmentRequestDataSource) {}

    isActiveClient(clientId: number): Promise<boolean> {
        return this.dataSource.isActiveClient(clientId);
    }

    findActivePrograms(): Promise<readonly IRequestOption[]> {
        return this.dataSource.findActivePrograms();
    }

    findProgram(
        programId: number,
    ): Promise<IProgramEnrollmentRequestStatus | null> {
        return this.dataSource.findProgram(programId);
    }

    exists(clientId: number, programId: number): Promise<boolean> {
        return this.dataSource.exists(clientId, programId);
    }

    async create(
        clientId: number,
        programId: number,
        date: Date,
        type: EnrollmentRequestType,
    ): Promise<IEnrollmentRequest | null> {
        const record = await this.dataSource.create(
            clientId,
            programId,
            date,
            type,
        );
        return record === null ? null : toEnrollmentRequest(record);
    }

    async findVisible(
        actor: IUserActor,
        filters: IEnrollmentRequestFilters,
    ): Promise<IEnrollmentRequest[]> {
        const records = await this.dataSource.findVisible(actor, filters);
        return records.map(toEnrollmentRequest);
    }

    deleteById(requestId: number, actor: IUserActor): Promise<boolean> {
        return this.dataSource.deleteById(requestId, actor);
    }
}
