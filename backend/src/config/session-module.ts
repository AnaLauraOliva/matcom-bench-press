import type { IAssignableClientGateway } from "../application/gateways/assignable-client-gateway.js";
import type { IRoutineAssignmentGateway } from "../application/gateways/routine-assignment-gateway.js";
import type { IRoutineGateway } from "../application/gateways/routine-gateway.js";
import type { ITrainingSessionGateway } from "../application/gateways/training-session-gateway.js";
import { RoutineAccessChecker } from "../application/services/routine-access-checker.js";
import { GetSessionInteractor } from "../application/use-cases/get-session/get-session-interactor.js";
import { ListSessionsInteractor } from "../application/use-cases/list-sessions/list-sessions-interactor.js";
import { RegisterSessionInteractor } from "../application/use-cases/register-session/register-session-interactor.js";
import { RoutineAccessPolicy } from "../domain/policies/routine-access-policy.js";
import { SessionPolicy } from "../domain/policies/session-policy.js";
import { GetSessionController } from "../interfaces/controllers/get-session-controller.js";
import { ListSessionsController } from "../interfaces/controllers/list-sessions-controller.js";
import { RegisterSessionController } from "../interfaces/controllers/register-session-controller.js";
import type { SessionResolver } from "../interfaces/http/session-resolver.js";

export interface SessionModuleDependencies {
    readonly trainingSessions: ITrainingSessionGateway;
    readonly routines: IRoutineGateway;
    readonly routineAssignments: IRoutineAssignmentGateway;
    readonly assignableClients: IAssignableClientGateway;
    readonly sessions: SessionResolver;
}

/** Cableado de los casos de uso y controladores de sesiones de entrenamiento. */
export function createSessionControllers({
    trainingSessions,
    routines,
    routineAssignments,
    assignableClients,
    sessions,
}: SessionModuleDependencies) {
    const sessionPolicy = new SessionPolicy();
    const routineAccessPolicy = new RoutineAccessPolicy();
    const routineAccessChecker = new RoutineAccessChecker(
        routines,
        routineAccessPolicy,
    );

    const registerSession = new RegisterSessionInteractor(
        trainingSessions,
        assignableClients,
        routineAssignments,
        routineAccessChecker,
        sessionPolicy,
    );
    const listSessions = new ListSessionsInteractor(
        trainingSessions,
        sessionPolicy,
    );
    const getSession = new GetSessionInteractor(
        trainingSessions,
        sessionPolicy,
    );

    return {
        registerSession: new RegisterSessionController(sessions, registerSession),
        listSessions: new ListSessionsController(sessions, listSessions),
        getSession: new GetSessionController(sessions, getSession),
    };
}
