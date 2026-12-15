import { TrainerAccessPolicy } from "../../../domain/policies/trainer-access-policy.js";
import { TrainerAccessDeniedError } from "../../errors/member-errors.js";
import type { ITrainerGateway } from "../../gateways/trainer-gateway.js";
import { toTrainerSummaryResponse } from "../../models/trainer-response.js";
import { ProgramAccessChecker } from "../../services/program-access-checker.js";
import type {
    IListTrainersInputBoundary,
    IListTrainersOutputBoundary,
    IListTrainersRequest,
} from "./list-trainers-boundaries.js";


    // Lista entrenadores con filtros. ADMIN ve todos; TRAINER/HEAD_TRAINER solo a quienes
    // comparten algún programa con ellos. Si se filtra por programa, el actor debe tener acceso a él.

export class ListTrainersInteractor implements IListTrainersInputBoundary {
    constructor(
        private readonly trainers: ITrainerGateway,
        private readonly policy: TrainerAccessPolicy,
        private readonly programAccess: ProgramAccessChecker,
    ) {}
    async execute(request: IListTrainersRequest, output: IListTrainersOutputBoundary): Promise<void> {
        const { actor, filters } = request;
        if (!this.policy.canList(actor.role)) {
            output.presentFailure(new TrainerAccessDeniedError());
            return;
        }
        if (filters.programId !== undefined) {
            const access = await this.programAccess.check(actor, filters.programId);
            if (!access.granted) {
                output.presentFailure(access.failure);
                return;
            }
        }
        const page = await this.trainers.findManyByScope(this.policy.scopeFor(actor), filters);
        const canSeeContact = this.policy.canSeeContact(actor.role);
        output.presentSuccess({
            items: page.items.map((t) => toTrainerSummaryResponse(t, canSeeContact)),
            page: filters.page,
            limit: filters.limit,
            total: page.total,
            totalPages: Math.ceil(page.total / filters.limit),
        });
    }
}
