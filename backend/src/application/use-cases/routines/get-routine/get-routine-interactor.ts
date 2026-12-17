//import { RoutineNotFoundError } from "../../../errors/shared/application-errors.js";
import { IRoutineStructureGateway } from "../../../gateways/routines/routine-structure-gateway.js";
import { toRoutineDetailsResponse } from "../../../models/routines/routine-details-response.js";
import { IGetRoutineRequest } from "../../../models/routines/target-routine-request.js";
import { RoutineAccessChecker } from "../../../services/routines/routine-access-checker.js";
import { RoutineStructureNameResolver } from "../../../services/routines/routine-structure-name-resolver.js";
import {
    IGetRoutineInputBoundary,
    IGetRoutineOutputBoundary,
} from "./get-routine-boundaries.js";

export class GetRoutineInteractor implements IGetRoutineInputBoundary {
    constructor(
        private readonly accessChecker: RoutineAccessChecker,
        private readonly structures: IRoutineStructureGateway,
        private readonly structureNames: RoutineStructureNameResolver,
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
            output.presentFailure(new RoutineNotFoundError())
        }*/
        if (request.includeBlocks) {
            structure = await this.structures.findStructureByRoutineId(
                request.routineId,
            );
            if (structure !== null) {
                structure = await this.structureNames.resolve(structure);
            }
        }
        output.presentSuccess({
            routine: toRoutineDetailsResponse(access.routine, structure),
        });
    }
}
