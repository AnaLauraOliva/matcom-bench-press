import {
    calculateCompletionRate,
    normalizeOptionalText,
    todayUtcDate,
} from "../../../../domain/entities/sessions/training-session.js";
import type { SessionPolicy } from "../../../../domain/policies/sessions/session-policy.js";
import {
    AssignmentClientNotFoundError,
    ClientNotActiveError,
    RoutineNotApprovedError,
} from "../../../errors/assignments/routine-assignment-errors.js";
import {
    InvalidSessionDataError,
    SessionAccessDeniedError,
    SessionRoutineNotActiveError,
} from "../../../errors/sessions/session-errors.js";
import type { IAssignableClientGateway } from "../../../gateways/assignments/assignable-client-gateway.js";
import type { IRoutineAssignmentGateway } from "../../../gateways/assignments/routine-assignment-gateway.js";
import type { ITrainingSessionGateway } from "../../../gateways/sessions/training-session-gateway.js";
import { toTrainingSessionResponse } from "../../../models/sessions/training-session-response.js";
import type { RoutineAccessChecker } from "../../../services/routines/routine-access-checker.js";
import type {
    IRegisterSessionInputBoundary,
    IRegisterSessionOutputBoundary,
    IRegisterSessionRequest,
} from "./register-session-boundaries.js";

/**
 * Registra una sesión de entrenamiento ejecutada por un cliente sobre una
 * rutina asignada y activa, validando consistencia, guardando las notas
 * por ejercicio y calculando la tasa de finalización.
 */
export class RegisterSessionInteractor implements IRegisterSessionInputBoundary {
    constructor(
        private readonly sessions: ITrainingSessionGateway,
        private readonly clients: IAssignableClientGateway,
        private readonly assignments: IRoutineAssignmentGateway,
        private readonly routineAccessChecker: RoutineAccessChecker,
        private readonly policy: SessionPolicy,
    ) {}

    async execute(
        request: IRegisterSessionRequest,
        output: IRegisterSessionOutputBoundary,
    ): Promise<void> {
        const { actor, routineId } = request;

        if (!this.policy.canCreate(actor.role)) {
            output.presentFailure(
                new SessionAccessDeniedError(
                    "Solo los clientes pueden registrar sesiones de entrenamiento.",
                ),
            );
            return;
        }

        const client = await this.clients.findById(actor.idUser);
        if (!client) {
            output.presentFailure(new AssignmentClientNotFoundError());
            return;
        }
        if (!client.isActive) {
            output.presentFailure(new ClientNotActiveError());
            return;
        }

        const access = await this.routineAccessChecker.checkUsable(
            actor,
            routineId,
            "registrar una sesión",
        );
        if (!access.granted) {
            output.presentFailure(access.failure);
            return;
        }

        if (access.routine.validation.status !== "Aprobada") {
            output.presentFailure(new RoutineNotApprovedError());
            return;
        }

        const assignment = await this.assignments.findOne(routineId, actor.idUser);
        if (!assignment || !this.policy.isAssignmentActive(assignment.state)) {
            output.presentFailure(new SessionRoutineNotActiveError());
            return;
        }

        const routineExerciseIds =
            await this.sessions.getRoutineExerciseIds(routineId);
        const executionDate = request.date ?? todayUtcDate();

        const problems = this.policy.validateConsistency({
            date: executionDate,
            today: todayUtcDate(),
            durationMinutes: request.durationMinutes,
            exercises: request.exercises,
            routineExerciseIds,
        });
        if (problems.length > 0) {
            output.presentFailure(new InvalidSessionDataError(problems));
            return;
        }

        const normalizedExercises = request.exercises.map((item) => ({
            exerciseId: item.exerciseId,
            completed: item.completed,
            notes: normalizeOptionalText(item.notes),
        }));
        const completedCount = normalizedExercises.filter(
            (item) => item.completed,
        ).length;
        const totalRoutineExercises = routineExerciseIds.length;
        const completionRate = calculateCompletionRate(
            completedCount,
            totalRoutineExercises,
        );

        const created = await this.sessions.create({
            clientId: actor.idUser,
            routineId,
            date: executionDate,
            durationMinutes: request.durationMinutes,
            observations: normalizeOptionalText(request.observations),
            exercises: normalizedExercises,
            totalRoutineExercises,
            completionRate,
        });

        output.presentSuccess({
            session: toTrainingSessionResponse(created),
        });
    }
}
