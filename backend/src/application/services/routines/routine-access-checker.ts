import { IRoutineSummary } from "../../../domain/entities/routines/routine-summary.js";
import { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { RoutineAccessPolicy } from "../../../domain/policies/routines/routine-access-policy.js";
import {
    ApplicationError,
    RoutineAccessDeniedError,
    RoutineInactiveError,
    RoutineNotFoundError,
} from "../../errors/shared/application-errors.js";
import { IRoutineGateway } from "../../gateways/routines/routine-gateway.js";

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
                failure: new RoutineNotFoundError(),
            };
        }

        if (!this.policy.canAccess(actor, found.facts)) {
            return {
                granted: false,
                failure: new RoutineAccessDeniedError(),
            };
        }

        return {
            granted: true,
            routine: found.routine,
        };
    }

    // Igual que check(), pero además exige que la rutina no esté eliminada
    // lógicamente. Se usa
    // en las operaciones que modifican o consumen la rutina; las consultas
    // históricas siguen usando check() para no perder el progreso.
    async checkUsable(
        actor: IUserActor,
        routineId: number,
        action = "operar con",
    ): Promise<RoutineAccessResult> {
        const result = await this.check(actor, routineId);
        if (!result.granted) return result;
        if (result.routine.isDeleted) {
            return {
                granted: false,
                failure: new RoutineInactiveError(action),
            };
        }
        return result;
    }
}
