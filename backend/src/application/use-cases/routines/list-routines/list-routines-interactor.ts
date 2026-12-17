import { RoutineAccessPolicy } from "../../../../domain/policies/routines/routine-access-policy.js";
import { IRoutineGateway } from "../../../gateways/routines/routine-gateway.js";
import { IListRoutinesRequest } from "../../../models/routines/list-routines-request.js";
import { toRoutineSummaryResponse } from "../../../models/routines/routine-summary-response.js";
import {
    IListRoutinesInputBoundary,
    IListRoutinesOutputBoundary,
} from "./list-routines-boundaries.js";

export class ListRoutinesInteractor implements IListRoutinesInputBoundary {
    constructor(
        private readonly routines: IRoutineGateway,
        private readonly accessPolicy: RoutineAccessPolicy,
    ) {}
    async execute(
        request: IListRoutinesRequest,
        output: IListRoutinesOutputBoundary,
    ): Promise<void> {
        const scope = this.accessPolicy.scopeFor(request.actor);
        const result = await this.routines.findManyByScope(scope, {
            page: request.page,
            limit: request.limit,
            sortBy: request.sortBy,
            sortOrder: request.sortOrder,
        });

        output.presentSuccess({
            routines: result.routines.map(toRoutineSummaryResponse),
            total: result.total,
            page: request.page,
            limit: request.limit,
            totalPages: Math.ceil(result.total / request.limit),
        });
    }
}