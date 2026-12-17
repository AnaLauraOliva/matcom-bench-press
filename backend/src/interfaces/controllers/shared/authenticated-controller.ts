import type { IUserActor } from "../../../domain/entities/users/user-actor.js";
import {
    authenticationRequired,
    deletedSession,
    inactiveSession,
    invalidToken,
} from "../../http/http-responses.js";
import type {
    IHttpController,
    IHttpRequest,
    IHttpResponse,
} from "../../http/http-types.js";
import type { SessionResolver } from "../../http/session-resolver.js";

// Base de los controladores que EXIGEN sesión: resuelve el token y le entrega el usuario a run().
export abstract class AuthenticatedController implements IHttpController {
    constructor(private readonly sessions: SessionResolver) {}

    async handle(request: IHttpRequest): Promise<IHttpResponse> {
        const session = await this.sessions.resolve(request.authorizationHeader);
        if (session.kind === "invalid") return invalidToken();
        if (session.kind === "inactive") return inactiveSession();
        if (session.kind === "deleted") return deletedSession();
        // Sin token (anónimo): estas rutas no son públicas.
        if (session.kind !== "authenticated") return authenticationRequired();
        return this.run(session.actor, request);
    }

    protected abstract run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse>;
}
