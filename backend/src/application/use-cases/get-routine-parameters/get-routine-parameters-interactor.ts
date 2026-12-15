import { toGenerationParametersResponse } from "../../models/generation-parameters-response.js";
import { ITargetRoutineRequest } from "../../models/target-routine-request.js";
import { RoutineAccessChecker } from "../../services/routine-access-checker.js";
import {
    IGetRoutineParametersInputBoundary,
    IGetRoutineParametersOutputBoundary,
} from "./get-routine-parameters-boundaries.js";

export class GetRoutineParametersInteractor implements IGetRoutineParametersInputBoundary {
    constructor(private readonly accessChecker: RoutineAccessChecker) {}
    async execute(
        request: ITargetRoutineRequest,
        output: IGetRoutineParametersOutputBoundary,
    ): Promise<void> {
        const access = await this.accessChecker.check(
            request.actor,
            request.routineId,
        );
        if (!access.granted) {
            output.presentFailure(access.failure);
            return;
        }
        output.presentSuccess({
            parameters: toGenerationParametersResponse(
                access.routine.parameters,
            ),
        });
    }
}
