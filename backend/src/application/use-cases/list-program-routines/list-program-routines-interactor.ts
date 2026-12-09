import { IRoutineGateway } from "../../gateways/routine-gateway.js";
import { toProgramSummaryResponse } from "../../models/program-summary-response.js";
import { toRoutineSummaryResponse } from "../../models/routine-summary-response.js";
import { ProgramAccessChecker } from "../../services/program-access-checker.js";
import { IListProgramRoutinesRequest, IProgramRoutinesInputBoundary, IProgramRoutinesOutputBoundary, IProgramRoutinesResponse } from "./list-program-routines-boundaries.js";

export class ListProgramRoutinesInteractor implements IProgramRoutinesInputBoundary{
    constructor(
        private readonly accessChecker: ProgramAccessChecker,
        private readonly routines: IRoutineGateway
    ){}
    async execute(request: IListProgramRoutinesRequest, output: IProgramRoutinesOutputBoundary): Promise<void> {
        const access = await this.accessChecker.check(request.actor, request.programId);
        if(!access.granted){
            output.presentFailure(access.failure);
            return;
        }
        const result = await this.routines.findManyByProgram(
            request.programId,
            request.filters,
            { page: request.page, limit: request.limit },
        );
        output.presentSuccess({
            program: toProgramSummaryResponse(access.program),
            routines: result.routines.map(toRoutineSummaryResponse),
            total: result.total,
            page: request.page,
            limit: request.limit,
            totalPages: Math.ceil(result.total / request.limit),
        })
    }
    
}