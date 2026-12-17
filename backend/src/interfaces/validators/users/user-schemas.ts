import { z } from "zod";
import { USER_LIST_SORT_FIELDS } from "../../../application/gateways/users/user-list-gateway.js";
import { GENDERS } from "../../../domain/entities/users/gender.js";
import { ROLES } from "../../../domain/entities/users/role.js";
import { email, newPassword } from "../auth/auth-schemas.js";
import { booleanQuery } from "../programs/program-schemas.js";

export const userIdParamsSchema = z.object({
    id: z.coerce.number().int().positive()
});

export const listUsersQuerySchema = z.object({
    search: z.string().trim().min(1).max(100).optional(),
    active: booleanQuery.optional(),
    role: z.enum(ROLES).optional(),
    sortBy: z.enum(USER_LIST_SORT_FIELDS).optional(),
    sortOrder: z.enum(["asc", "desc"]).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
});

// Actualización parcial de la información del usuario. No se acepta `role`:
// el rol de una cuenta no se cambia desde este endpoint.
export const updateUserBodySchema = z
    .object({
        name: z
            .string()
            .trim()
            .min(1, "El nombre es obligatorio")
            .max(100)
            .describe("Nombre; se quitan espacios al inicio y al final (máximo 100 caracteres).")
            .optional(),
        email: email.optional(),
        phone: z
            .string()
            .trim()
            .min(1, "El teléfono es obligatorio")
            .max(30)
            .describe("Teléfono de contacto (máximo 30 caracteres).")
            .optional(),
        password: newPassword.optional(),
        age: z
            .number()
            .int()
            .positive()
            .max(120)
            .describe("Edad en años (1–120). Solo para clientes.")
            .optional(),
        gender: z
            .enum(GENDERS)
            .describe("Género del cliente. Solo para clientes.")
            .optional(),
        idLocation: z
            .int()
            .positive()
            .describe("ID de una sede existente. Solo para clientes.")
            .optional(),
        specialty: z
            .string()
            .trim()
            .min(1, "La especialidad es obligatoria")
            .max(100)
            .describe("Especialidad del entrenador (máximo 100 caracteres). Solo para entrenadores.")
            .optional(),
    })
    .strict()
    .refine((body) => Object.keys(body).length > 0, {
        message: "Debes enviar al menos un campo para actualizar.",
    });
