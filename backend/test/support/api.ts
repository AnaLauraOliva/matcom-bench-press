/**
 * Utilidades compartidas por las pruebas de integración del backend.
 *
 * Requisitos:
 *   - PostgreSQL y MongoDB levantados y con los datos de ejemplo.
 *   - Backend en marcha (`make start` o `npm run dev`).
 *
 * La URL del backend se puede cambiar con la variable API_URL.
 */

import assert from "node:assert/strict";

export const BASE_URL = process.env.API_URL ?? "http://localhost:3000";

export interface ApiResponse {
    readonly status: number;
    readonly body: any;
}

export interface RequestOptions {
    readonly token?: string;
    readonly body?: unknown;
}

export async function request(
    method: string,
    path: string,
    options: RequestOptions = {},
): Promise<ApiResponse> {
    const headers: Record<string, string> = {};
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    if (options.token !== undefined) {
        headers.Authorization = `Bearer ${options.token}`;
    }

    let response: Response;
    try {
        response = await fetch(`${BASE_URL}${path}`, {
            method,
            headers,
            body:
                options.body === undefined
                    ? undefined
                    : JSON.stringify(options.body),
        });
    } catch (error) {
        throw new Error(
            `No se pudo conectar con ${BASE_URL}. ` +
                `¿Está el backend levantado? Ejecuta "make start" o "npm run dev" en backend. ` +
                `Causa: ${String(error)}`,
        );
    }

    return { status: response.status, body: await readBody(response) };
}

/** Envía un cuerpo tal cual, sin serializarlo (para probar JSON mal formado). */
export async function requestRaw(
    method: string,
    path: string,
    rawBody: string,
): Promise<ApiResponse> {
    const response = await fetch(`${BASE_URL}${path}`, {
        method,
        headers: { "Content-Type": "application/json" },
        body: rawBody,
    });
    return { status: response.status, body: await readBody(response) };
}

async function readBody(response: Response): Promise<any> {
    const text = await response.text();
    if (text.length === 0) return undefined;
    try {
        return JSON.parse(text);
    } catch {
        return text;
    }
}

export async function login(email: string, password: string): Promise<string> {
    const response = await request("POST", "/api/auth/login", {
        body: { email, password },
    });
    assert.equal(
        response.status,
        200,
        `No se pudo iniciar sesión con ${email}. ` +
            `¿Ejecutaste "make db-seed"? Respuesta: ${JSON.stringify(response.body)}`,
    );
    assert.equal(typeof response.body?.token, "string");
    return response.body.token;
}

export function assertError(
    response: ApiResponse,
    status: number,
    code: string,
    message?: string,
): void {
    assert.equal(
        response.status,
        status,
        `Se esperaba ${status} pero llegó ${response.status}: ${JSON.stringify(response.body)}`,
    );
    assert.equal(
        response.body?.error?.code,
        code,
        `Se esperaba el código ${code}: ${JSON.stringify(response.body)}`,
    );
    if (message !== undefined) {
        assert.equal(
            response.body?.error?.message,
            message,
            `Se esperaba el mensaje "${message}": ${JSON.stringify(response.body)}`,
        );
    }
}

let sequence = 0;

/** Sufijo único para emails y nombres que no deben chocar entre ejecuciones. */
export function uniqueSuffix(): string {
    sequence += 1;
    return `${Date.now().toString(36)}${process.pid.toString(36)}${sequence}`;
}

export function uniqueEmail(prefix: string): string {
    return `${prefix}.${uniqueSuffix()}@gym.test`;
}

export function uniquePhone(): string {
    const digits = Math.floor(Math.random() * 1_000_000_000)
        .toString()
        .padStart(9, "0");
    return `+53${digits}`;
}

/** Sesiones del seed usadas por varias suites. */
export const SEED_USERS = {
    admin: { email: "diana.admin@gym.test", password: "Dimoon2!" },
    headTrainer: {
        email: "satoru.trainer@gym.test",
        password: "WeWillRockYou2026!",
    },
    headTrainer13: {
        email: "rafael.trainer@gym.test",
        password: "WeWillRockYou2026!",
    },
    trainer7: {
        email: "ironman.trainer@gym.test",
        password: "WeWillRockYou2026!",
    },
    trainer8: {
        email: "escanor.trainer@gym.test",
        password: "WeWillRockYou2026!",
    },
    trainer12: {
        email: "marta.trainer@gym.test",
        password: "WeWillRockYou2026!",
    },
    client9: { email: "light.client@gym.test", password: "WeWillRockYou2026!" },
    client10: { email: "derek.client@gym.test", password: "WeWillRockYou2026!" },
    client11: {
        email: "firefist.client@gym.test",
        password: "WeWillRockYou2026!",
    },
    client14: {
        email: "laura.mendez@gym.test",
        password: "WeWillRockYou2026!",
    },
} as const;
