import { ITrainingProgram } from "../../domain/entities/training-program.js";
import { IUserActor } from "../../domain/entities/user-actor.js";
import { ProgramAccessPolicy } from "../../domain/policies/program-access-policy.js";
import {
    ApplicationError,
    ProgramAccessDeniedError,
    ProgramNotFoundError,
} from "../errors/application-errors.js";
import { IProgramGateway } from "../gateways/program-gateway.js";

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
                failure: new ProgramNotFoundError(programId),
            };
        }
        if (!this.policy.canAccess(actor, found.facts)) {
            return {
                granted: false,
                failure: new ProgramAccessDeniedError(programId),
            };
        }
        return { granted: true, program: found.program };
    }
}
