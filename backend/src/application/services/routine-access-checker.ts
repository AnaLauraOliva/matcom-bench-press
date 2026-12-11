import { IRoutineSummary } from "../../domain/entities/routine-summary.js";
import { IUserActor } from "../../domain/entities/user-actor.js";
import { RoutineAccessPolicy } from "../../domain/policies/routine-access-policy.js";
import {
    ApplicationError,
    RoutineAccessDeniedError,
    RoutineNotFoundError,
} from "../errors/application-errors.js";
import { IRoutineGateway } from "../gateways/routine-gateway.js";

export type RoutineAccessResult =
    | { granted: true; routine: IRoutineSummary }
    | { granted: false; failure: ApplicationError };

export class RoutineAccessChecker {
    constructor(
        private readonly routines: IRoutineGateway,
        private readonly policy: RoutineAccessPolicy,
    ) {}
    async check(
        actor: IUserActor,
        routineId: number,
    ): Promise<RoutineAccessResult> {
        const found = await this.routines.findByIdWithAccess(actor, routineId);
        if (!found) {
            return {
                granted: false,
                failure: new RoutineNotFoundError(routineId),
            };
        }

        if (!this.policy.canAccess(actor, found.facts)) {
            return {
                granted: false,
                failure: new RoutineAccessDeniedError(routineId),
            };
        }

        return {
            granted: true,
            routine: found.routine,
        };
    }
}
