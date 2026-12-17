import type {
    IRoutineAssignmentRequestFilters,
    IRoutineAssignmentRequestGateway,
    IRoutineAssignmentRequestStatus,
} from "../../../application/gateways/assignments/routine-assignment-request-gateway.js";
import type {
    IRoutineAssignmentRequest,
    RoutineAssignmentRequestType,
} from "../../../domain/entities/assignments/routine-assignment-request.js";
import type { IRequestableRoutine } from "../../../domain/entities/assignments/requestable-routine.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import type {
    IRoutineAssignmentRequestDataSource,
    IRoutineAssignmentRequestRecord,
} from "../../data-sources/assignments/routine-assignment-request-data-source.js";

const toRoutineAssignmentRequest = (
    record: IRoutineAssignmentRequestRecord,
): IRoutineAssignmentRequest => ({
    id: record.idRequest,
    clientId: record.clientId,
    clientName: record.clientName,
    routineId: record.routineId,
    routineName: record.routineName,
    date: record.date,
    type: record.type,
});

// Adapta el data source de solicitudes de asignación a las entidades de dominio.
export class RoutineAssignmentRequestGatewayImpl
    implements IRoutineAssignmentRequestGateway
{
    constructor(
        private readonly dataSource: IRoutineAssignmentRequestDataSource,
    ) {}

    isActiveClient(clientId: number): Promise<boolean> {
        return this.dataSource.isActiveClient(clientId);
    }

    findRoutinesSharingActiveProgram(
        clientId: number,
    ): Promise<readonly IRequestableRoutine[]> {
        return this.dataSource.findRoutinesSharingActiveProgram(clientId);
    }

    findRoutine(
        routineId: number,
    ): Promise<IRoutineAssignmentRequestStatus | null> {
        return this.dataSource.findRoutine(routineId);
    }

    isRoutineAssigned(
        clientId: number,
        routineId: number,
    ): Promise<boolean> {
        return this.dataSource.isRoutineAssigned(clientId, routineId);
    }

    findSharedPrograms(
        clientId: number,
        routineId: number,
    ): Promise<number[]> {
        return this.dataSource.findSharedPrograms(clientId, routineId);
    }

    hasPermissionInAllPrograms(
        trainerId: number,
        programIds: readonly number[],
    ): Promise<boolean> {
        return this.dataSource.hasPermissionInAllPrograms(
            trainerId,
            programIds,
        );
    }

    exists(clientId: number, routineId: number): Promise<boolean> {
        return this.dataSource.exists(clientId, routineId);
    }

    async create(
        clientId: number,
        routineId: number,
        date: Date,
        type: RoutineAssignmentRequestType,
    ): Promise<IRoutineAssignmentRequest | null> {
        const record = await this.dataSource.create(
            clientId,
            routineId,
            date,
            type,
        );
        return record === null ? null : toRoutineAssignmentRequest(record);
    }

    async findVisible(
        actor: IUserActor,
        filters: IRoutineAssignmentRequestFilters,
    ): Promise<IRoutineAssignmentRequest[]> {
        const records = await this.dataSource.findVisible(actor, filters);
        return records.map(toRoutineAssignmentRequest);
    }

    deleteById(requestId: number, actor: IUserActor): Promise<boolean> {
        return this.dataSource.deleteById(requestId, actor);
    }
}
