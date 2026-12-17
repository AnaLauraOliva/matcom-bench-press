import { TrainerAccessPolicy } from "../../../../domain/policies/trainers/trainer-access-policy.js";
import { TrainerNotFoundError } from "../../../errors/programs/program-errors.js";
import { TrainerAccessDeniedError } from "../../../errors/users/member-errors.js";
import type { ITrainerGateway } from "../../../gateways/trainers/trainer-gateway.js";
import { toTrainerProgramResponse } from "../../../models/trainers/trainer-response.js";
import type {
    IListTrainerProgramsInputBoundary,
    IListTrainerProgramsOutputBoundary,
    IListTrainerProgramsRequest,
} from "./list-trainer-programs-boundaries.js";


    // Programas en los que un entrenador puede generar y/o validar rutinas.
    // Lo consultan el ADMIN o el propio entrenador.
 
export class ListTrainerProgramsInteractor implements IListTrainerProgramsInputBoundary {
    constructor(
        private readonly trainers: ITrainerGateway,
        private readonly policy: TrainerAccessPolicy,
    ) {}
    async execute(request: IListTrainerProgramsRequest, output: IListTrainerProgramsOutputBoundary): Promise<void> {
        const { actor, trainerId, filters } = request;
        // Primero el permiso, para no revelar si el entrenador existe
        if (!this.policy.canViewPrograms(actor, trainerId)) {
            output.presentFailure(new TrainerAccessDeniedError());
            return;
        }
        if (!(await this.trainers.exists(trainerId))) {
            output.presentFailure(new TrainerNotFoundError());
            return;
        }
        const programs = await this.trainers.findPrograms(trainerId, filters);
        output.presentSuccess({ trainerId, programs: programs.map(toTrainerProgramResponse) });
    }
}
