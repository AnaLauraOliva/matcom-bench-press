import type {
    CreateAdjustmentRequestResult,
    IAdjustmentRequestFilters,
    IAdjustmentRequestGateway,
    IAdjustmentRequestPage,
    IAdjustmentRequestTarget,
    INewAdjustmentRequestData,
    ITrainerRoutineEligibility,
    UpdateAdjustmentRequestResult,
} from "../../application/gateways/adjustment-request-gateway.js";
import {
    isAdjustmentRequestState,
    type AdjustmentRequestState,
    type AdjustmentRequestTargetState,
    type IAdjustmentRequest,
    type IAdjustmentTrainerOption,
} from "../../domain/entities/adjustment-request.js";
import type { IUserActor } from "../../domain/entities/user-actor.js";
import type {
    IAdjustmentRequestDataSource,
    IAdjustmentRequestRecord,
    UpdateAdjustmentRequestRecordOutcome,
} from "../data-sources/adjustment-request-data-source.js";

function toEntity(record: IAdjustmentRequestRecord): IAdjustmentRequest {
    if (!isAdjustmentRequestState(record.state)) {
        throw new Error(
            `Estado de solicitud de ajuste desconocido "${record.state}" (solicitud ${record.idRequest}).`,
        );
    }

    return {
        id: record.idRequest,
        clientId: record.idClient,
        clientName: record.clientName,
        trainerId: record.idTrainer,
        trainerName: record.trainerName,
        routineId: record.idRoutine,
        routineName: record.routineName,
        reason: record.reason,
        result: record.result,
        state: record.state,
        date: record.date,
        resolvedAt: record.resolvedAt,
    };
}

function toUpdateResult(
    outcome: UpdateAdjustmentRequestRecordOutcome,
): UpdateAdjustmentRequestResult {
    switch (outcome.outcome) {
        case "updated":
            return { outcome: "updated", request: toEntity(outcome.record) };
        case "not-found":
            return { outcome: "not-found" };
        case "invalid-state":
            return { outcome: "invalid-state" };
    }
}

export class AdjustmentRequestGatewayImpl
    implements IAdjustmentRequestGateway
{
    constructor(private readonly dataSource: IAdjustmentRequestDataSource) {}

    async findEligibleTrainersForRoutine(
        routineId: number,
    ): Promise<readonly IAdjustmentTrainerOption[]> {
        const records =
            await this.dataSource.findEligibleTrainersForRoutine(routineId);
        return records.map((record) => ({
            trainerId: record.idTrainer,
            name: record.name,
            specialty: record.specialty,
            isHeadTrainer: record.isHeadTrainer,
        }));
    }

    findTrainerEligibilityForRoutine(
        trainerId: number,
        routineId: number,
    ): Promise<ITrainerRoutineEligibility | null> {
        return this.dataSource.findTrainerEligibilityForRoutine(
            trainerId,
            routineId,
        );
    }

    async create(
        data: INewAdjustmentRequestData,
    ): Promise<CreateAdjustmentRequestResult> {
        const created = await this.dataSource.create({
            idClient: data.clientId,
            idTrainer: data.trainerId,
            idRoutine: data.routineId,
            reason: data.reason,
            date: data.date,
        });
        if (created === null) return { outcome: "already-open" };
        return { outcome: "created", request: toEntity(created) };
    }

    async findVisible(
        actor: IUserActor,
        filters: IAdjustmentRequestFilters,
    ): Promise<IAdjustmentRequestPage> {
        const page = await this.dataSource.findVisible(actor, filters);
        return {
            items: page.records.map(toEntity),
            total: page.total,
        };
    }

    async findByIdWithAccess(
        actor: IUserActor,
        requestId: number,
    ): Promise<IAdjustmentRequestTarget | null> {
        const found = await this.dataSource.findByIdWithAccess(
            actor,
            requestId,
        );
        if (!found) return null;
        return {
            request: toEntity(found.record),
            attendsRoutineProgram: found.attendsRoutineProgram,
            clientIsActive: found.clientIsActive,
        };
    }

    async updateState(data: {
        readonly requestId: number;
        readonly expectedStates: readonly AdjustmentRequestState[];
        readonly state: Exclude<AdjustmentRequestTargetState, "Aplicado">;
        readonly result?: string | null;
        readonly resolvedAt?: Date | null;
    }): Promise<UpdateAdjustmentRequestResult> {
        const outcome = await this.dataSource.updateState({
            idRequest: data.requestId,
            expectedStates: data.expectedStates,
            state: data.state,
            result: data.result,
            resolvedAt: data.resolvedAt,
        });
        return toUpdateResult(outcome);
    }

    async applyAdjustment(data: {
        readonly requestId: number;
        readonly expectedStates: readonly AdjustmentRequestState[];
        readonly clientId: number;
        readonly oldRoutineId: number;
        readonly newRoutineId: number;
        readonly result: string;
        readonly resolvedAt: Date;
    }): Promise<UpdateAdjustmentRequestResult> {
        const outcome = await this.dataSource.applyAdjustment({
            idRequest: data.requestId,
            expectedStates: data.expectedStates,
            idClient: data.clientId,
            idOldRoutine: data.oldRoutineId,
            idNewRoutine: data.newRoutineId,
            result: data.result,
            resolvedAt: data.resolvedAt,
        });
        return toUpdateResult(outcome);
    }
}
