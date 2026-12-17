import type {
    AssignRoutineResult,
    ChangeAssignmentStateResult,
    IRoutineAssignmentGateway,
} from "../../../application/gateways/assignments/routine-assignment-gateway.js";
import {
    type AssignmentState,
    isAssignmentState,
} from "../../../domain/entities/assignments/assignment-state.js";
import type { IRoutineAssignment } from "../../../domain/entities/assignments/routine-assignment.js";
import type {
    IRoutineAssignmentDataSource,
    IRoutineAssignmentRecord,
} from "../../data-sources/assignments/routine-assignment-data-source.js";

export class RoutineAssignmentGatewayImpl implements IRoutineAssignmentGateway {
    constructor(private readonly dataSource: IRoutineAssignmentDataSource) {}

    exists(routineId: number, clientId: number): Promise<boolean> {
        return this.dataSource.exists(routineId, clientId);
    }

    async assign(
        routineId: number,
        clientId: number,
    ): Promise<AssignRoutineResult> {
        return this.dataSource.assign(routineId, clientId);
    }

    async findOne(
        routineId: number,
        clientId: number,
    ): Promise<IRoutineAssignment | null> {
        const record = await this.dataSource.findOne(routineId, clientId);
        return record ? toAssignment(record) : null;
    }

    async findByClient(
        clientId: number,
        state?: AssignmentState,
    ): Promise<readonly IRoutineAssignment[]> {
        const records = await this.dataSource.findByClient(clientId, state);
        return records.map(toAssignment);
    }

    async changeState(
        routineId: number,
        clientId: number,
        state: AssignmentState,
    ): Promise<ChangeAssignmentStateResult> {
        const updated = await this.dataSource.updateState(
            routineId,
            clientId,
            state,
        );
        return updated ? "updated" : "not-found";
    }
}

// Traduce el registro a la entidad. El estado es texto libre en la BD:
// un valor desconocido es un dato corrupto (inesperado), así que se deja lanzar
function toAssignment(record: IRoutineAssignmentRecord): IRoutineAssignment {
    if (!isAssignmentState(record.state)) {
        throw new Error(
            `Estado de asignación desconocido "${record.state}".`,
        );
    }
    return {
        routineId: record.idRoutine,
        clientId: record.idClient,
        state: record.state,
    };
}
