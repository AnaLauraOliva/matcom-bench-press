import { z } from "zod";
import { GENDERS } from "../../domain/entities/gender.js";
import { email, newPassword } from "./auth-schemas.js";

export const userIdParamsSchema = z.object({
    id: z.coerce.number().int().positive()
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
