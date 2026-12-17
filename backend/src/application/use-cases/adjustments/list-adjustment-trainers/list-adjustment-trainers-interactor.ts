import type { IAdjustmentRequestGateway } from "../../../gateways/adjustments/adjustment-request-gateway.js";
import { toAdjustmentTrainerOptionResponse } from "../../../models/adjustments/adjustment-request-response.js";
import type { RoutineAccessChecker } from "../../../services/routines/routine-access-checker.js";
import type {
    IListAdjustmentTrainersInputBoundary,
    IListAdjustmentTrainersOutputBoundary,
    IListAdjustmentTrainersRequest,
} from "./list-adjustment-trainers-boundaries.js";

/** Lista los entrenadores activos con permiso en al menos un programa de la rutina dada. */
export class ListAdjustmentTrainersInteractor
    implements IListAdjustmentTrainersInputBoundary
{
    constructor(
        private readonly routineAccessChecker: RoutineAccessChecker,
        private readonly requests: IAdjustmentRequestGateway,
    ) {}

    async execute(
        { actor, routineId }: IListAdjustmentTrainersRequest,
        output: IListAdjustmentTrainersOutputBoundary,
    ): Promise<void> {
        const access = await this.routineAccessChecker.checkUsable(
            actor,
            routineId,
            "solicitar un ajuste",
        );
        if (!access.granted) {
            output.presentFailure(access.failure);
            return;
        }

        const trainers =
            await this.requests.findEligibleTrainersForRoutine(routineId);
        output.presentSuccess({
            routineId,
            trainers: trainers.map(toAdjustmentTrainerOptionResponse),
        });
    }
}
