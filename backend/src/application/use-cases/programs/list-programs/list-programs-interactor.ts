import { ProgramAccessPolicy } from "../../../../domain/policies/programs/program-access-policy.js";
import { ProgramAccessDeniedError } from "../../../errors/shared/application-errors.js";
import { IProgramGateway } from "../../../gateways/programs/program-gateway.js";
import {
    IListProgramsInputBoundary,
    IListProgramsOutputBoundary,
    IListProgramsRequest,
} from "./list-programs-boundaries.js";
import { toProgramSummaryResponse } from "../../../models/programs/program-summary-response.js";

export class ListProgramsInteractor implements IListProgramsInputBoundary {
    constructor(
        private readonly programs: IProgramGateway,
        private readonly policy: ProgramAccessPolicy,
    ) {}
    async execute(
        request: IListProgramsRequest,
        output: IListProgramsOutputBoundary,
    ): Promise<void> {
        if (!this.policy.canView(request.actor.role)) {
            output.presentFailure(new ProgramAccessDeniedError());
            return;
        }
        const result = await this.programs.findMany(
            request.actor,
            request.filters,
            { page: request.page, limit: request.limit },
        );
        output.presentSuccess({
            programs: result.programs.map(toProgramSummaryResponse),
            total: result.total,
            page: request.page,
            limit: request.limit,
            totalPages: Math.ceil(result.total / request.limit),
        });
    }
}
