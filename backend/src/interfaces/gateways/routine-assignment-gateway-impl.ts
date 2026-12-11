import type {
    AssignRoutineResult,
    IRoutineAssignmentGateway,
} from "../../application/gateways/routine-assignment-gateway.js";
import type { IRoutineAssignmentDataSource } from "../data-sources/routine-assignment-data-source.js";

export class RoutineAssignmentGatewayImpl implements IRoutineAssignmentGateway {
    constructor(private readonly dataSource: IRoutineAssignmentDataSource) {}

    exists(routineId: number, clientId: number): Promise<boolean> {
        return this.dataSource.exists(routineId, clientId);
    }

    async assign(
        routineId: number,
        clientId: number,
    ): Promise<AssignRoutineResult> {
        const inserted = await this.dataSource.insert(routineId, clientId);
        return inserted ? "assigned" : "already-assigned";
    }
}
