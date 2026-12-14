/**
 * Pruebas de integración HTTP para la exportación a PDF (`?format=pdf`) en los 9 reportes.
 *
 * Requisitos:
 *   - PostgreSQL y MongoDB levantados y con seed (`make db-migrate && make db-seed`).
 *   - Backend en marcha (`npx tsx src/config/main.ts` o `npm run dev`).
 *
 * Ejecutar:
 *   npm run test:pdf-export
 */

import assert from "node:assert/strict";
import "dotenv/config";
import { after, before, describe, test } from "node:test";
import { createPrismaClient } from "../src/infrastructure/database/prisma/prisma-client.js";
import {
    assertError,
    BASE_URL,
    login,
    request,
    SEED_USERS,
} from "./support/api.js";

const prisma = createPrismaClient(process.env.DATABASE_URL ?? "");
const tokens: Record<string, string> = {};

interface ISeedRefs {
    readonly programId: number;
    readonly validatorId: number;
    readonly routineIds: readonly [number, number];
}

let refs: ISeedRefs;

async function fetchBinary(
    path: string,
    token?: string,
): Promise<{ status: number; headers: Headers; bytes: Uint8Array; text: string }> {
    const response = await fetch(`${BASE_URL}${path}`, {
        method: "GET",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const buffer = new Uint8Array(await response.arrayBuffer());
    return {
        status: response.status,
        headers: response.headers,
        bytes: buffer,
        text: Buffer.from(buffer).toString("utf8"),
    };
}

function assertPdfAttachment(
    res: { status: number; headers: Headers; bytes: Uint8Array; text: string },
    expectedNameFragment?: string,
): void {
    assert.equal(
        res.status,
        200,
        `Se esperaba 200 PDF pero llegó ${res.status}: ${res.text.slice(0, 300)}`,
    );
    const contentType = res.headers.get("content-type") ?? "";
    assert.match(contentType, /^application\/pdf\b/i);

    const disposition = res.headers.get("content-disposition") ?? "";
    assert.match(disposition, /^attachment; filename="[^"]+\.pdf"$/);
    if (expectedNameFragment !== undefined) {
        assert.ok(
            disposition.includes(expectedNameFragment),
            `Se esperaba '${expectedNameFragment}' en Content-Disposition (${disposition})`,
        );
    }

    assert.ok(res.bytes.byteLength > 400, "PDF vacío o demasiado pequeño");
    const signature = Buffer.from(res.bytes.subarray(0, 5)).toString("ascii");
    assert.equal(signature, "%PDF-", `Firma PDF inválida: ${signature}`);
}

before(async () => {
    tokens.admin = await login(SEED_USERS.admin.email, SEED_USERS.admin.password);
    tokens.client9 = await login(
        SEED_USERS.client9.email,
        SEED_USERS.client9.password,
    );

    const headTrainer = await prisma.user.findUnique({
        where: { email: SEED_USERS.headTrainer.email },
        select: { idUser: true },
    });
    const program = await prisma.trainingProgram.findFirst({
        orderBy: { idProgram: "asc" },
        select: { idProgram: true },
    });
    const routines = await prisma.routine.findMany({
        orderBy: { idRoutine: "asc" },
        take: 2,
        select: { idRoutine: true },
    });

    assert.ok(headTrainer, "No se encontró el headTrainer del seed");
    assert.ok(program, "No se encontró un programa en la base de datos");
    assert.equal(routines.length, 2, "Se necesitan al menos 2 rutinas en el seed");

    refs = {
        programId: program.idProgram,
        validatorId: headTrainer.idUser,
        routineIds: [routines[0]!.idRoutine, routines[1]!.idRoutine],
    };
});

after(async () => {
    await prisma.$disconnect();
});

describe("Exportación PDF centralizada (?format=pdf)", () => {
    test("los 9 endpoints de reporte devuelven un PDF válido para ADMIN", async () => {
        const cases: readonly {
            readonly label: string;
            readonly path: string;
            readonly filenameHint: string;
        }[] = [
            {
                label: "GET /api/report/routine",
                path: `/api/report/routine?programId=${refs.programId}&format=pdf`,
                filenameHint: "reporte-rutinas-autogeneradas-programa-",
            },
            {
                label: "GET /api/report/progress",
                path: "/api/report/progress?format=pdf",
                filenameHint: "reporte-progreso-",
            },
            {
                label: "GET /api/report/exercise-abandonment",
                path: "/api/report/exercise-abandonment?format=pdf",
                filenameHint: "reporte-abandono-ejercicios-",
            },
            {
                label: "GET /api/report/intensity-performance",
                path: "/api/report/intensity-performance?format=pdf",
                filenameHint: "reporte-desempeno-intensidad.pdf",
            },
            {
                label: "GET /api/report/adjustment-performance",
                path: "/api/report/adjustment-performance?format=pdf",
                filenameHint: "reporte-desempeno-ajustes.pdf",
            },
            {
                label: "GET /api/report/routine-performance",
                path: "/api/report/routine-performance?format=pdf",
                filenameHint: "reporte-desempeno-rutinas.pdf",
            },
            {
                label: "GET /api/programs/:id/top-exercises",
                path: `/api/programs/${refs.programId}/top-exercises?format=pdf`,
                filenameHint: `reporte-ejercicios-frecuentes-programa-${refs.programId}.pdf`,
            },
            {
                label: "GET /api/validators/:id/routines",
                path: `/api/validators/${refs.validatorId}/routines?format=pdf`,
                filenameHint: `reporte-validaciones-validador-${refs.validatorId}.pdf`,
            },
            {
                label: "GET /api/routines/comparison",
                path: `/api/routines/comparison?ids=${refs.routineIds[0]},${refs.routineIds[1]}&format=pdf`,
                filenameHint: "reporte-comparacion-rutinas.pdf",
            },
        ];

        for (const testCase of cases) {
            const res = await fetchBinary(testCase.path, tokens.admin);
            assertPdfAttachment(res, testCase.filenameHint);
        }
    });

    test("acepta filtros y ordenamiento combinados con ?format=pdf", async () => {
        const res = await fetchBinary(
            `/api/report/routine-performance?programId=${refs.programId}&sortBy=routineName&sortOrder=asc&format=pdf`,
            tokens.admin,
        );
        assertPdfAttachment(res, "reporte-desempeno-rutinas.pdf");

        const clientProgress = await fetchBinary(
            "/api/report/progress?recentLimit=5&format=pdf",
            tokens.client9,
        );
        assertPdfAttachment(clientProgress, "reporte-progreso-cliente-");
    });

    test("mantiene respuesta JSON por defecto y con ?format=json", async () => {
        const omitted = await request("GET", "/api/report/routine-performance", {
            token: tokens.admin,
        });
        assert.equal(omitted.status, 200);
        assert.ok(omitted.body.summary);

        const explicitJson = await request(
            "GET",
            "/api/report/routine-performance?format=json",
            { token: tokens.admin },
        );
        assert.equal(explicitJson.status, 200);
        assert.deepEqual(explicitJson.body, omitted.body);
    });

    test("rechaza valores inválidos de format con 400 INVALID_DATA en JSON", async () => {
        const res = await request("GET", "/api/report/progress?format=xml", {
            token: tokens.admin,
        });
        assertError(res, 400, "INVALID_DATA");

        const cmpRes = await request(
            "GET",
            `/api/routines/comparison?ids=${refs.routineIds[0]},${refs.routineIds[1]}&format=csv`,
            { token: tokens.admin },
        );
        assertError(cmpRes, 400, "INVALID_DATA");
    });

    test("preserva errores 401, 403 y 404 en JSON incluso cuando se envía format=pdf", async () => {
        const unauth = await request(
            "GET",
            "/api/report/routine-performance?format=pdf",
        );
        assertError(unauth, 401, "AUTHENTICATION_REQUIRED");

        const forbidden = await request(
            "GET",
            "/api/report/intensity-performance?format=pdf",
            { token: tokens.client9 },
        );
        assert.equal(forbidden.status, 403);
        assert.ok(forbidden.body?.error?.code);

        const notFound = await request(
            "GET",
            "/api/programs/999999/top-exercises?format=pdf",
            { token: tokens.admin },
        );
        assert.equal(notFound.status, 404);
        assert.ok(notFound.body?.error?.code);
    });

    test("GET /openapi.json documenta format=pdf y application/pdf", async () => {
        const res = await request("GET", "/openapi.json");
        assert.equal(res.status, 200);
        const pathDoc = res.body.paths?.["/api/report/routine-performance"]?.get;
        assert.ok(pathDoc);
        assert.ok(
            pathDoc.parameters?.some(
                (p: { name: string }) => p.name === "format",
            ),
        );
        assert.ok(pathDoc.responses?.["200"]?.content?.["application/pdf"]);
    });
});
