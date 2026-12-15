export interface IHttpRequest {
    readonly body: unknown;
    readonly query: Readonly<Record<string, string | undefined>>;
    readonly params: Readonly<Record<string, string | undefined>>;
    readonly authorizationHeader: string | undefined;
}

export interface IHttpResponse {
    readonly status: number;
    readonly body?: unknown;
    readonly binary?: Uint8Array | undefined;
    readonly headers?: Readonly<Record<string, string>> | undefined;
}

export interface IHttpController {
    handle(req: IHttpRequest): Promise<IHttpResponse>;
}
