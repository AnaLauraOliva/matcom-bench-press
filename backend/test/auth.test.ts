/**
 * Pruebas de integración de autenticación: login y registro.
 *
 * Requisitos: PostgreSQL con seed y backend en marcha.
 * Ejecutar: npm run test:auth
 */

import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import "dotenv/config";
import { createPrismaClient } from "../src/infrastructure/database/prisma/prisma-client.js";
import {
    assertError,
    login,
    request,
    requestRaw,
    SEED_USERS,
    uniqueEmail,
    uniquePhone,
} from "./support/api.js";

const sessions: Record<string, string> = {};
const prisma = createPrismaClient(process.env.DATABASE_URL ?? "");
const createdUserIds: number[] = [];

function clientBody(email: string, phone: string) {
    return {
        name: "Cliente de Prueba",
        email,
        phone,
        password: "Password123!",
        role: "CLIENT",
        age: 30,
        gender: "MASCULINO",
        idLocation: 1,
    };
}

describe("API de autenticación", () => {
    before(async () => {
        sessions.admin = await login(
            SEED_USERS.admin.email,
            SEED_USERS.admin.password,
        );
        sessions.headTrainer = await login(
            SEED_USERS.headTrainer.email,
            SEED_USERS.headTrainer.password,
        );
        sessions.trainer7 = await login(
            SEED_USERS.trainer7.email,
            SEED_USERS.trainer7.password,
        );
    });

    after(async () => {
        try {
            if (createdUserIds.length > 0) {
                const ids = { in: createdUserIds };

                // Eliminar primero las especializaciones que tienen FK hacia User.
                // HeadTrainer depende de Trainer, por eso se elimina antes.
                await prisma.headTrainer.deleteMany({
                    where: { idHeadTrainer: ids },
                });
                await prisma.client.deleteMany({
                    where: { idClient: ids },
                });
                await prisma.admin.deleteMany({
                    where: { idAdmin: ids },
                });
                await prisma.trainer.deleteMany({
                    where: { idTrainer: ids },
                });

                // Finalmente se eliminan los usuarios registrados por esta suite.
                await prisma.user.deleteMany({
                    where: { idUser: ids },
                });
            }
        } finally {
            await prisma.$disconnect();
        }
    });

    describe("POST /api/auth/login", () => {
        test("inicia sesión como admin y devuelve el usuario público", async () => {
            const response = await request("POST", "/api/auth/login", {
                body: SEED_USERS.admin,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(typeof response.body.token, "string");
            assert.ok(response.body.token.length > 0);
            assert.equal(response.body.user.idUser, 1);
            assert.equal(response.body.user.role, "ADMIN");
            assert.equal(response.body.user.active, true);
            assert.equal(response.body.user.email, SEED_USERS.admin.email);
            assert.equal(response.body.user.password, undefined);
        });

        test("inicia sesión como head trainer (usuario 6)", async () => {
            const response = await request("POST", "/api/auth/login", {
                body: SEED_USERS.headTrainer,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(response.body.user.idUser, 6);
            assert.equal(response.body.user.role, "HEAD_TRAINER");
        });

        test("inicia sesión como trainer 7", async () => {
            const response = await request("POST", "/api/auth/login", {
                body: SEED_USERS.trainer7,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(response.body.user.idUser, 7);
            assert.equal(response.body.user.role, "TRAINER");
        });

        test("inicia sesión como cliente 9", async () => {
            const response = await request("POST", "/api/auth/login", {
                body: SEED_USERS.client9,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(response.body.user.idUser, 9);
            assert.equal(response.body.user.role, "CLIENT");
        });

        test("normaliza espacios y mayúsculas del email", async () => {
            const response = await request("POST", "/api/auth/login", {
                body: {
                    email: "  DIANA.ADMIN@GYM.TEST  ",
                    password: SEED_USERS.admin.password,
                },
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(response.body.user.idUser, 1);
        });

        test("rechaza una contraseña incorrecta", async () => {
            const response = await request("POST", "/api/auth/login", {
                body: {
                    email: SEED_USERS.admin.email,
                    password: "contraseña-incorrecta",
                },
            });
            assertError(response, 401, "INVALID_CREDENTIALS");
        });

        test("rechaza un email que no existe", async () => {
            const response = await request("POST", "/api/auth/login", {
                body: {
                    email: "nadie@gym.test",
                    password: "Password123!",
                },
            });
            assertError(response, 401, "INVALID_CREDENTIALS");
        });

        test("rechaza un email con formato inválido", async () => {
            const response = await request("POST", "/api/auth/login", {
                body: { email: "no-es-email", password: "Password123!" },
            });
            assertError(response, 400, "INVALID_DATA");
        });

        test("exige la contraseña", async () => {
            const response = await request("POST", "/api/auth/login", {
                body: { email: SEED_USERS.admin.email },
            });
            assertError(response, 400, "INVALID_DATA");
        });

        test("rechaza un cuerpo JSON mal formado", async () => {
            const response = await requestRaw(
                "POST",
                "/api/auth/login",
                '{"email": "diana.admin@gym.test",',
            );
            assertError(response, 400, "MALFORMED_JSON");
        });
    });

    describe("POST /api/auth/register", () => {
        test("sin sesión permite registrar un cliente", async () => {
            const email = uniqueEmail("cliente");
            const response = await request("POST", "/api/auth/register", {
                body: clientBody(email, uniquePhone()),
            });

            assert.equal(response.status, 201, JSON.stringify(response.body));
            assert.equal(response.body.user.role, "CLIENT");
            assert.equal(response.body.user.active, true);
            assert.equal(response.body.user.email, email);
            assert.equal(typeof response.body.user.idUser, "number");
            assert.ok(response.body.user.idUser > 0);
            createdUserIds.push(response.body.user.idUser);
            assert.equal(response.body.user.password, undefined);
        });

        test("sin sesión no permite registrar un trainer", async () => {
            const response = await request("POST", "/api/auth/register", {
                body: {
                    name: "Entrenador No Autorizado",
                    email: uniqueEmail("trainer"),
                    phone: uniquePhone(),
                    password: "Password123!",
                    role: "TRAINER",
                    specialty: "Fuerza",
                },
            });
            assertError(response, 403, "REGISTRATION_NOT_ALLOWED");
        });

        test("sin sesión no permite registrar un admin", async () => {
            const response = await request("POST", "/api/auth/register", {
                body: {
                    name: "Admin No Autorizado",
                    email: uniqueEmail("admin"),
                    phone: uniquePhone(),
                    password: "Password123!",
                    role: "ADMIN",
                },
            });
            assertError(response, 403, "REGISTRATION_NOT_ALLOWED");
        });

        test("un trainer no puede registrar clientes", async () => {
            const response = await request("POST", "/api/auth/register", {
                token: sessions.trainer7,
                body: clientBody(uniqueEmail("cliente.trainer"), uniquePhone()),
            });

            assertError(response, 403, "REGISTRATION_NOT_ALLOWED");
        });

        test("un trainer no puede registrar otro trainer", async () => {
            const response = await request("POST", "/api/auth/register", {
                token: sessions.trainer7,
                body: {
                    name: "Otro Entrenador",
                    email: uniqueEmail("trainer2"),
                    phone: uniquePhone(),
                    password: "Password123!",
                    role: "TRAINER",
                    specialty: "Cardio",
                },
            });
            assertError(response, 403, "REGISTRATION_NOT_ALLOWED");
        });

        test("un head trainer no puede registrar trainers", async () => {
            const response = await request("POST", "/api/auth/register", {
                token: sessions.headTrainer,
                body: {
                    name: "Entrenador Nuevo",
                    email: uniqueEmail("trainer.nuevo"),
                    phone: uniquePhone(),
                    password: "Password123!",
                    role: "TRAINER",
                    specialty: "Movilidad",
                },
            });

            assertError(response, 403, "REGISTRATION_NOT_ALLOWED");
        });

        test("un head trainer no puede registrar clientes", async () => {
            const response = await request("POST", "/api/auth/register", {
                token: sessions.headTrainer,
                body: clientBody(
                    uniqueEmail("cliente.headtrainer"),
                    uniquePhone(),
                ),
            });

            assertError(response, 403, "REGISTRATION_NOT_ALLOWED");
        });

        test("un admin puede registrar un trainer", async () => {
            const response = await request("POST", "/api/auth/register", {
                token: sessions.admin,
                body: {
                    name: "Entrenador del Admin",
                    email: uniqueEmail("trainer.admin"),
                    phone: uniquePhone(),
                    password: "Password123!",
                    role: "TRAINER",
                    specialty: "Fuerza",
                },
            });

            assert.equal(response.status, 201, JSON.stringify(response.body));
            assert.equal(response.body.user.role, "TRAINER");
            createdUserIds.push(response.body.user.idUser);
        });

        test("rechaza un email ya registrado", async () => {
            const response = await request("POST", "/api/auth/register", {
                body: clientBody(SEED_USERS.admin.email, uniquePhone()),
            });
            assertError(response, 409, "EMAIL_ALREADY_EXISTS");
        });

        test("rechaza un teléfono ya registrado", async () => {
            const response = await request("POST", "/api/auth/register", {
                body: {
                    ...clientBody(uniqueEmail("telefono"), "55501010"),
                },
            });
            assertError(response, 409, "PHONE_ALREADY_EXISTS");
        });

        test("rechaza una sede inexistente", async () => {
            const response = await request("POST", "/api/auth/register", {
                body: {
                    ...clientBody(uniqueEmail("sede"), uniquePhone()),
                    idLocation: 999,
                },
            });
            assertError(response, 422, "INVALID_LOCATION");
        });

        test("un cliente sin edad no se puede registrar", async () => {
            const body: Record<string, unknown> = {
                ...clientBody(uniqueEmail("sin.edad"), uniquePhone()),
            };
            delete body.age;

            const response = await request("POST", "/api/auth/register", {
                body,
            });
            assertError(response, 400, "INVALID_DATA");
        });

        test("un cliente con género inválido no se puede registrar", async () => {
            const response = await request("POST", "/api/auth/register", {
                body: {
                    ...clientBody(uniqueEmail("genero"), uniquePhone()),
                    gender: "DESCONOCIDO",
                },
            });
            assertError(response, 400, "INVALID_DATA");
        });

        test("rechaza un token inválido al registrar", async () => {
            const response = await request("POST", "/api/auth/register", {
                token: "esto-no-es-un-token",
                body: clientBody(uniqueEmail("token"), uniquePhone()),
            });
            assertError(response, 401, "INVALID_TOKEN");
        });
    });
});
