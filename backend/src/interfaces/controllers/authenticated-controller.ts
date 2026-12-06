import { IUserActor } from "../../domain/entities/user-actor.js";
import {
    authenticationRequired,
    deletedSession,
    inactiveSession,
    invalidToken,
} from "../http/http-responses.js";
import {
    IHttpController,
    IHttpRequest,
    IHttpResponse,
} from "../http/http-types.js";
import { SessionResolver } from "../http/session-resolver.js";

export abstract class AuthenticatedController implements IHttpController {
    constructor(private readonly sessions: SessionResolver) {}
    async handle(req: IHttpRequest): Promise<IHttpResponse> {
        const session = await this.sessions.resolve(req.authorizationHeader);
        if (session.kind === "anonymous") return authenticationRequired();
        if (session.kind === "invalid") return invalidToken();
        if (session.kind === "inactive") return inactiveSession();
        if (session.kind === "deleted") return deletedSession();
        return this.run(session.actor, req);
    }
    protected abstract run(
        actor: IUserActor,
        request: IHttpRequest,
    ): Promise<IHttpResponse>;
}
