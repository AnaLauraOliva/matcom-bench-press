import { ITrainingProgram } from "../../domain/entities/training-program.js";
import { IUserActor } from "../../domain/entities/user-actor.js";
import { IProgramAccessFacts, ProgramAccessScope } from "../../domain/policies/program-access-policy.js";

export interface IProgramFilters {
    readonly search?: string;
    readonly active?: boolean;
    readonly canGenerate?: boolean;
    readonly canValidate?: boolean;
}

export interface IProgramWithAccess {
    readonly program: ITrainingProgram;
    readonly facts: IProgramAccessFacts;
}

export interface IProgramGateway {
    findManyByScope(scope: ProgramAccessScope, filters: IProgramFilters): Promise<ITrainingProgram[]>;
    findByIdWithAccess(actor: IUserActor, programId: number): Promise<IProgramWithAccess | null>;
}