import { ITrainingProgram } from "../../../domain/entities/programs/training-program.js";
import { IUserActor } from "../../../domain/entities/users/user-actor.js";
import { ProgramAccessPolicy } from "../../../domain/policies/programs/program-access-policy.js";
import {
    ApplicationError,
    ProgramAccessDeniedError,
    ProgramNotFoundError,
} from "../../errors/shared/application-errors.js";
import { IProgramGateway } from "../../gateways/programs/program-gateway.js";

export type ProgramAccessResult =
    | { granted: true; program: ITrainingProgram }
    | { granted: false; failure: ApplicationError };

export class ProgramAccessChecker {
    constructor(
        private readonly programs: IProgramGateway,
        private readonly policy: ProgramAccessPolicy,
    ) {}
    async check(
        actor: IUserActor,
        programId: number,
    ): Promise<ProgramAccessResult> {
        if (!this.policy.canConsult(actor.role)) {
            return { granted: false, failure: new ProgramAccessDeniedError() };
        }
        const found = await this.programs.findByIdWithAccess(actor, programId);
        if (!found) {
            return {
                granted: false,
                failure: new ProgramNotFoundError(),
            };
        }
        if (!this.policy.canAccess(actor, found.facts)) {
            return {
                granted: false,
                failure: new ProgramAccessDeniedError(),
            };
        }
        return { granted: true, program: found.program };
    }
}
