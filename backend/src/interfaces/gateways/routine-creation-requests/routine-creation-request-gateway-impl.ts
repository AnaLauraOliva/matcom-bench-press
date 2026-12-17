import type {
    IRoutineCreationRequestFilters,
    IRoutineCreationRequestGateway,
    IProgramStatus,
} from "../../../application/gateways/routine-creation-requests/routine-creation-request-gateway.js";
import type {
    IRoutineCreationRequest,
    RoutineCreationRequestState,
} from "../../../domain/entities/routine-creation-requests/routine-creation-request.js";
import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import type {
    IRoutineCreationRequestDataSource,
    IRoutineCreationRequestRecord,
} from "../../data-sources/routine-creation-requests/routine-creation-request-data-source.js";

const toRoutineCreationRequest = (
    record: IRoutineCreationRequestRecord,
): IRoutineCreationRequest => ({
    id: record.idRequest,
    headTrainerId: record.headTrainerId,
    headTrainerName: record.headTrainerName,
    message: record.message,
    programs: record.programs,
    state: record.state,
    date: record.date,
});

// Adapta el data source de solicitudes de creación de rutinas al dominio.
export class RoutineCreationRequestGatewayImpl
    implements IRoutineCreationRequestGateway
{
    constructor(private readonly dataSource: IRoutineCreationRequestDataSource) {}

    findPrograms(programIds: readonly number[]): Promise<IProgramStatus[]> {
        return this.dataSource.findPrograms(programIds);
    }

    hasValidationPermissionInAll(
        headTrainerId: number,
        programIds: readonly number[],
    ): Promise<boolean> {
        return this.dataSource.hasValidationPermissionInAll(
            headTrainerId,
            programIds,
        );
    }

    hasGenerationPermissionInAll(
        trainerId: number,
        programIds: readonly number[],
    ): Promise<boolean> {
        return this.dataSource.hasGenerationPermissionInAll(
            trainerId,
            programIds,
        );
    }

    async create(
        headTrainerId: number,
        message: string,
        programIds: readonly number[],
        date: Date,
    ): Promise<IRoutineCreationRequest> {
        const record = await this.dataSource.create(
            headTrainerId,
            message,
            programIds,
            date,
        );
        return toRoutineCreationRequest(record);
    }

    async findVisible(
        actor: IUserActor,
        filters: IRoutineCreationRequestFilters,
    ): Promise<IRoutineCreationRequest[]> {
        const records = await this.dataSource.findVisible(actor, filters);
        return records.map(toRoutineCreationRequest);
    }

    async findById(id: number): Promise<IRoutineCreationRequest | null> {
        const record = await this.dataSource.findById(id);
        return record === null ? null : toRoutineCreationRequest(record);
    }

    async changeState(
        id: number,
        expectedState: RoutineCreationRequestState,
        newState: RoutineCreationRequestState,
    ): Promise<IRoutineCreationRequest | null> {
        const record = await this.dataSource.changeState(
            id,
            expectedState,
            newState,
        );
        return record === null ? null : toRoutineCreationRequest(record);
    }
}
