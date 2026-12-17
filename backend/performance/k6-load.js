/**
 * Prueba de rendimiento con k6 sobre los endpoints principales del backend.
 *
 * Requisitos:
 *   - PostgreSQL y MongoDB levantados con los datos de ejemplo.
 *   - Backend en marcha (`make start`).
 *   - k6 instalado, o Docker para ejecutarlo con la imagen grafana/k6.
 *
 * Uso:
 *   make perf
 *   # o directamente:
 *   k6 run backend/performance/k6-load.js
 *
 * Variables de entorno opcionales:
 *   BASE_URL      URL del backend (por defecto http://localhost:3000).
 *   VUS           Usuarios virtuales máximos (por defecto 10).
 *   PERF_EMAIL    Usuario con el que se inicia sesión (por defecto ADMIN del seed).
 *   PERF_PASSWORD Contraseña de ese usuario.
 */

import http from "k6/http";
import { check, sleep } from "k6";

const BASE_URL = __ENV.BASE_URL || "http://localhost:3000";
const EMAIL = __ENV.PERF_EMAIL || "diana.admin@gym.test";
const PASSWORD = __ENV.PERF_PASSWORD || "Dimoon2!";
const TARGET_VUS = Number.parseInt(__ENV.VUS || "10", 10);
if (!Number.isInteger(TARGET_VUS) || TARGET_VUS < 1) {
    throw new Error(`VUS debe ser un entero positivo (recibido: ${__ENV.VUS}).`);
}
const RAMP_UP_VUS = Math.max(1, Math.ceil(TARGET_VUS / 2));

export const options = {
    scenarios: {
        load: {
            executor: "ramping-vus",
            startVUs: 0,
            stages: [
                { duration: "10s", target: RAMP_UP_VUS },
                { duration: "20s", target: TARGET_VUS },
                { duration: "10s", target: 0 },
            ],
            gracefulRampDown: "5s",
        },
    },
    thresholds: {
        http_req_failed: ["rate<0.01"],
        http_req_duration: ["p(95)<200"],
        checks: ["rate>0.99"],
    },
    summaryTrendStats: ["avg", "min", "med", "p(90)", "p(95)", "max"],
};

export function setup() {
    const response = http.post(
        `${BASE_URL}/api/auth/login`,
        JSON.stringify({ email: EMAIL, password: PASSWORD }),
        {
            headers: { "Content-Type": "application/json" },
            tags: { endpoint: "login" },
        },
    );
    const body = response.json();
    const token = body && typeof body === "object" ? body.token : undefined;
    check(response, {
        "login responde 200 con token": (res) =>
            res.status === 200 && typeof token === "string",
    });
    if (response.status !== 200 || typeof token !== "string") {
        throw new Error(
            `Login falló (${response.status}). ¿Ejecutaste "make db-seed"? Respuesta: ${response.body}`,
        );
    }
    return { token };
}

const ENDPOINTS = [
    { name: "routines", path: "/api/routines?page=1&limit=20" },
    { name: "programs", path: "/api/programs" },
    { name: "exercises", path: "/api/exercises?page=1&limit=20" },
    { name: "progress_report", path: "/api/report/progress" },
    {
        name: "validator_routines",
        path: "/api/validators/13/routines?page=1&limit=20",
    },
];

export default function (data) {
    const endpoint = ENDPOINTS[__ITER % ENDPOINTS.length];
    const response = http.get(`${BASE_URL}${endpoint.path}`, {
        headers: { Authorization: `Bearer ${data.token}` },
        tags: { endpoint: endpoint.name },
    });
    check(response, {
        [`${endpoint.name} responde 200`]: (res) => res.status === 200,
    });
    sleep(0.5);
}
