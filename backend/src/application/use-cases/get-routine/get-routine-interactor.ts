//import { RoutineNotFoundError } from "../../errors/application-errors.js";
import { IRoutineStructureGateway } from "../../gateways/routine-structure-gateway.js";
import { toRoutineDetailsResponse } from "../../models/routine-details-response.js";
import { IGetRoutineRequest } from "../../models/target-routine-request.js";
import { RoutineAccessChecker } from "../../services/routine-access-checker.js";
import {
    IGetRoutineInputBoundary,
    IGetRoutineOutputBoundary,
} from "./get-routine-boundaries.js";

export class GetRoutineInteractor implements IGetRoutineInputBoundary {
    constructor(
        private readonly accessChecker: RoutineAccessChecker,
        private readonly structures: IRoutineStructureGateway,
    ) {}
    async execute(
        request: IGetRoutineRequest,
        output: IGetRoutineOutputBoundary,
    ): Promise<void> {
        const access = await this.accessChecker.check(
            request.actor,
            request.routineId,
        );
        if (!access.granted) {
            output.presentFailure(access.failure);
            return;
        }

        let structure = null;
        // En caso de que estructura vacía deba lanzar un error quitar el comentario y quitar el if que no está comentado
        /*if (!request.includeBlocks){
            output.presentFailure(new RoutineNotFoundError(request.routineId))
        }*/
        if (request.includeBlocks) {
            structure = await this.structures.findStructureByRoutineId(
                request.routineId,
            );
        }
        output.presentSuccess({
            routine: toRoutineDetailsResponse(access.routine, structure),
        });
    }
}
