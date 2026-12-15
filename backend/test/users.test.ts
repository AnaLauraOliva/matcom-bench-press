/**
 * Pruebas de integración de usuarios: consulta, desactivación y borrado lógico.
 *
 * Requisitos: PostgreSQL con seed y backend en marcha.
 * Ejecutar: npm run test:users
 */

import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import "dotenv/config";
import { createPrismaClient } from "../src/infrastructure/database/prisma/prisma-client.js";
import {
    assertError,
    login,
    request,
    SEED_USERS,
    uniqueEmail,
    uniquePhone,
} from "./support/api.js";

const sessions: Record<string, string> = {};
const prisma = createPrismaClient(process.env.DATABASE_URL ?? "");
const createdUserIds: number[] = [];

const PASSWORD = "Password123!";

interface DisposableClient {
    readonly id: number;
    readonly email: string;
    readonly phone: string;
    readonly token: string;
}

async function createClient(): Promise<DisposableClient> {
    const email = uniqueEmail("usuario.cliente");
    const phone = uniquePhone();
    const registered = await request("POST", "/api/auth/register", {
        body: {
            name: "Cliente Desechable",
            email,
            phone,
            password: PASSWORD,
            role: "CLIENT",
            age: 33,
            gender: "FEMENINO",
            idLocation: 2,
        },
    });
    assert.equal(registered.status, 201, JSON.stringify(registered.body));

    const id = registered.body.user.idUser as number;
    createdUserIds.push(id);

    return {
        id,
        email,
        phone,
        token: await login(email, PASSWORD),
    };
}

describe("API de usuarios", () => {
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
        sessions.client9 = await login(
            SEED_USERS.client9.email,
            SEED_USERS.client9.password,
        );
    });

    after(async () => {
        try {
            // DELETE /api/users/:id implementa borrado lógico: los perfiles
            // Client siguen existiendo y deben eliminarse antes que User.
            if (createdUserIds.length > 0) {
                const ids = { in: createdUserIds };

                await prisma.client.deleteMany({
                    where: { idClient: ids },
                });

                // El usuario se elimina físicamente solo después de su perfil.
                await prisma.user.deleteMany({
                    where: { idUser: ids },
                });
            }
        } finally {
            await prisma.$disconnect();
        }
    });

    describe("GET /api/users/:id", () => {
        test("el admin puede consultar su propio perfil", async () => {
            const response = await request("GET", "/api/users/1", {
                token: sessions.admin,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            const user = response.body.user;
            assert.equal(user.idUser, 1);
            assert.equal(user.role, "ADMIN");
            assert.equal(user.active, true);
            assert.equal(user.email, SEED_USERS.admin.email);
            assert.equal(user.age, undefined);
            assert.equal(user.specialty, undefined);
            assert.equal(user.password, undefined);
        });

        test("el admin ve el detalle de un cliente con sede", async () => {
            const response = await request("GET", "/api/users/9", {
                token: sessions.admin,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            const user = response.body.user;
            assert.equal(user.idUser, 9);
            assert.equal(user.role, "CLIENT");
            assert.equal(user.age, 23);
            assert.equal(user.gender, "MASCULINO");
            assert.deepEqual(user.location, {
                idLocation: 1,
                name: "Sede Centro",
            });
        });

        test("el admin ve el detalle de un trainer con especialidad", async () => {
            const response = await request("GET", "/api/users/7", {
                token: sessions.admin,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            const user = response.body.user;
            assert.equal(user.role, "TRAINER");
            assert.equal(user.specialty, "Acondicionamiento físico");
            assert.equal(user.age, undefined);
        });

        test("el head trainer 6 ve el detalle de un trainer", async () => {
            const response = await request("GET", "/api/users/8", {
                token: sessions.headTrainer,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(response.body.user.role, "TRAINER");
        });

        test("el head trainer 6 no puede ver a un admin", async () => {
            const response = await request("GET", "/api/users/1", {
                token: sessions.headTrainer,
            });
            assertError(response, 403, "USER_ACCESS_DENIED");
        });

        test("el trainer 7 puede ver a un cliente", async () => {
            const response = await request("GET", "/api/users/9", {
                token: sessions.trainer7,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(response.body.user.role, "CLIENT");
        });

        test("el trainer 7 no puede ver a otro trainer", async () => {
            const response = await request("GET", "/api/users/8", {
                token: sessions.trainer7,
            });
            assertError(response, 403, "USER_ACCESS_DENIED");
        });

        test("el cliente 9 puede ver su propio perfil", async () => {
            const response = await request("GET", "/api/users/9", {
                token: sessions.client9,
            });

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(response.body.user.idUser, 9);
        });

        test("el cliente 9 no puede ver a otro cliente", async () => {
            const response = await request("GET", "/api/users/10", {
                token: sessions.client9,
            });
            assertError(response, 403, "USER_ACCESS_DENIED");
        });

        test("el cliente 9 no puede ver a un trainer", async () => {
            const response = await request("GET", "/api/users/7", {
                token: sessions.client9,
            });
            assertError(response, 403, "USER_ACCESS_DENIED");
        });

        test("devuelve 404 si el usuario no existe", async () => {
            const response = await request("GET", "/api/users/999", {
                token: sessions.admin,
            });
            assertError(response, 404, "USER_NOT_FOUND");
        });

        test("rechaza un id no numérico", async () => {
            const response = await request("GET", "/api/users/abc", {
                token: sessions.admin,
            });
            assertError(response, 400, "INVALID_DATA");
        });

        test("rechaza la petición sin token", async () => {
            const response = await request("GET", "/api/users/1");
            assertError(response, 401, "AUTHENTICATION_REQUIRED");
        });

        test("rechaza un token inválido", async () => {
            const response = await request("GET", "/api/users/1", {
                token: "esto-no-es-un-token",
            });
            assertError(response, 401, "INVALID_TOKEN");
        });
    });

    describe("PATCH /api/users/:id", () => {
        test("el admin actualiza los datos de un cliente", async () => {
            const client = await createClient();

            const response = await request(
                "PATCH",
                `/api/users/${client.id}`,
                {
                    token: sessions.admin,
                    body: {
                        name: "Cliente Actualizado",
                        age: 40,
                        gender: "OTRO",
                        idLocation: 1,
                    },
                },
            );

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(response.body.user.name, "Cliente Actualizado");
            assert.equal(response.body.user.age, 40);
            assert.equal(response.body.user.gender, "OTRO");
            assert.deepEqual(response.body.user.location, {
                idLocation: 1,
                name: "Sede Centro",
            });
        });

        test("un cliente actualiza su propio perfil", async () => {
            const client = await createClient();
            const newPhone = uniquePhone();

            const response = await request(
                "PATCH",
                `/api/users/${client.id}`,
                {
                    token: client.token,
                    body: { name: "Auto Actualizado", phone: newPhone },
                },
            );

            assert.equal(response.status, 200, JSON.stringify(response.body));
            assert.equal(response.body.user.name, "Auto Actualizado");
            assert.equal(response.body.user.phone, newPhone);
        });

        test("un cliente no puede actualizar a otro cliente", async () => {
            const client = await createClient();

            const response = await request(
                "PATCH",
                `/api/users/${client.id}`,
                {
                    token: sessions.client9,
                    body: { name: "No Permitido" },
                },
            );

            assertError(response, 403, "USER_ACCESS_DENIED");
        });

        test("rechaza campos que no corresponden al rol", async () => {
            const response = await request("PATCH", "/api/users/1", {
                token: sessions.admin,
                body: { specialty: "No aplica a un admin" },
            });

            assertError(response, 400, "INVALID_USER_DATA");
        });

        test("rechaza un email ya registrado", async () => {
            const client = await createClient();

            const response = await request(
                "PATCH",
                `/api/users/${client.id}`,
                {
                    token: sessions.admin,
                    body: { email: SEED_USERS.admin.email },
                },
            );

            assertError(response, 409, "EMAIL_ALREADY_EXISTS");
        });

        test("rechaza una sede inexistente", async () => {
            const client = await createClient();

            const response = await request(
                "PATCH",
                `/api/users/${client.id}`,
                {
                    token: sessions.admin,
                    body: { idLocation: 999 },
                },
            );

            assertError(response, 422, "INVALID_LOCATION");
        });

        test("devuelve 404 si el usuario no existe", async () => {
            const response = await request("PATCH", "/api/users/999", {
                token: sessions.admin,
                body: { name: "Fantasma" },
            });

            assertError(response, 404, "USER_NOT_FOUND");
        });

        test("rechaza la petición sin token", async () => {
            const response = await request("PATCH", "/api/users/9", {
                body: { name: "Sin Sesión" },
            });

            assertError(response, 401, "AUTHENTICATION_REQUIRED");
        });
    });

    describe("PATCH /api/users/:id/deactivate", () => {
        test("el admin desactiva una cuenta y esta deja de operar", async () => {
            const client = await createClient();

            const deactivated = await request(
                "PATCH",
                `/api/users/${client.id}/deactivate`,
                { token: sessions.admin },
            );
            assert.equal(
                deactivated.status,
                204,
                JSON.stringify(deactivated.body),
            );
            assert.equal(deactivated.body, undefined);

            // La cuenta desactivada se trata como inexistente para consultas.
            const details = await request("GET", `/api/users/${client.id}`, {
                token: sessions.admin,
            });
            assertError(details, 404, "USER_NOT_FOUND");

            // Ya no puede iniciar sesión.
            const loginAttempt = await request("POST", "/api/auth/login", {
                body: { email: client.email, password: PASSWORD },
            });
            assertError(loginAttempt, 403, "INACTIVE_USER");

            // Su token anterior tampoco sirve.
            const withOldToken = await request("GET", `/api/users/${client.id}`, {
                token: client.token,
            });
            assertError(withOldToken, 403, "INACTIVE_USER");
        });

        test("devuelve 404 si el usuario no existe", async () => {
            const response = await request(
                "PATCH",
                "/api/users/999/deactivate",
                { token: sessions.admin },
            );
            assertError(response, 404, "USER_NOT_FOUND");
        });

        test("un cliente no puede desactivar a otro cliente", async () => {
            const response = await request(
                "PATCH",
                "/api/users/10/deactivate",
                { token: sessions.client9 },
            );
            assertError(response, 403, "USER_ACCESS_DENIED");
        });

        test("rechaza la petición sin token", async () => {
            const response = await request(
                "PATCH",
                "/api/users/10/deactivate",
            );
            assertError(response, 401, "AUTHENTICATION_REQUIRED");
        });
    });

    describe("DELETE /api/users/:id", () => {
        test("el admin elimina una cuenta y la anonimiza", async () => {
            const client = await createClient();

            const deleted = await request("DELETE", `/api/users/${client.id}`, {
                token: sessions.admin,
            });
            assert.equal(deleted.status, 204, JSON.stringify(deleted.body));
            assert.equal(deleted.body, undefined);

            const details = await request("GET", `/api/users/${client.id}`, {
                token: sessions.admin,
            });
            assertError(details, 404, "USER_DELETED");

            // El email queda anonimizado, por lo que el login no la encuentra.
            const loginAttempt = await request("POST", "/api/auth/login", {
                body: { email: client.email, password: PASSWORD },
            });
            assertError(loginAttempt, 401, "INVALID_CREDENTIALS");

            // El token emitido antes del borrado deja de valer.
            const withOldToken = await request("GET", `/api/users/${client.id}`, {
                token: client.token,
            });
            assertError(withOldToken, 404, "USER_DELETED");
        });

        test("un cliente puede eliminar su propia cuenta", async () => {
            const client = await createClient();

            const deleted = await request("DELETE", `/api/users/${client.id}`, {
                token: client.token,
            });
            assert.equal(deleted.status, 204, JSON.stringify(deleted.body));

            const afterDelete = await request("POST", "/api/auth/login", {
                body: { email: client.email, password: PASSWORD },
            });
            assertError(afterDelete, 401, "INVALID_CREDENTIALS");
        });

        test("devuelve 404 si el usuario no existe", async () => {
            const response = await request("DELETE", "/api/users/999", {
                token: sessions.admin,
            });
            assertError(response, 404, "USER_NOT_FOUND");
        });

        test("un cliente no puede eliminar a otro cliente", async () => {
            const response = await request("DELETE", "/api/users/10", {
                token: sessions.client9,
            });
            assertError(response, 403, "USER_ACCESS_DENIED");
        });

        test("rechaza un id no numérico", async () => {
            const response = await request("DELETE", "/api/users/abc", {
                token: sessions.admin,
            });
            assertError(response, 400, "INVALID_DATA");
        });

        test("rechaza la petición sin token", async () => {
            const response = await request("DELETE", "/api/users/10");
            assertError(response, 401, "AUTHENTICATION_REQUIRED");
        });
    });
});
