import { IRoutineFilters, IRoutineGateway } from "../../../gateways/routines/routine-gateway.js";
import { IUserActor } from "../../../../domain/entities/users/user-actor.js";
import { toProgramSummaryResponse } from "../../../models/programs/program-summary-response.js";
import { toRoutineSummaryResponse } from "../../../models/routines/routine-summary-response.js";
import { ProgramAccessChecker } from "../../../services/programs/program-access-checker.js";
import { IListProgramRoutinesRequest, IProgramRoutinesInputBoundary, IProgramRoutinesOutputBoundary, IProgramRoutinesResponse } from "./list-program-routines-boundaries.js";

export class ListProgramRoutinesInteractor implements IProgramRoutinesInputBoundary{
    constructor(
        private readonly accessChecker: ProgramAccessChecker,
        private readonly routines: IRoutineGateway
    ){}

    // El cliente solo ve por defecto sus rutinas asignadas. Con assignment=all
    // puede ver todo el programa y con assignment=not_assigned las que aún no
    // tiene asignadas. Los demás roles no se ven afectados por este filtro.
    private filtersFor(actor: IUserActor, filters: IRoutineFilters): IRoutineFilters {
        if (actor.role !== "CLIENT") {
            return {
                ...filters,
                assignment: undefined,
                assignmentClientId: undefined,
            };
        }

        const assignment = filters.assignment ?? "assigned";
        if (assignment === "all") {
            return {
                ...filters,
                assignment,
                assignmentClientId: undefined,
                assignedClientId: undefined,
            };
        }

        return {
            ...filters,
            assignment,
            assignmentClientId: actor.idUser,
            // Un cliente no puede consultar las rutinas asignadas a otro.
            assignedClientId: undefined,
        };
    }

    async execute(request: IListProgramRoutinesRequest, output: IProgramRoutinesOutputBoundary): Promise<void> {
        const access = await this.accessChecker.check(request.actor, request.programId);
        if(!access.granted){
            output.presentFailure(access.failure);
            return;
        }
        const result = await this.routines.findManyByProgram(
            request.programId,
            this.filtersFor(request.actor, request.filters),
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