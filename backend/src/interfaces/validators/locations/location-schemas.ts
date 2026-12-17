import z from "zod";
import {
    LOCATION_MANAGE_SORT_FIELDS,
} from "../../../application/gateways/locations/location-gateway.js";

export const locationIdParamsSchema = z.object({
    id: z.coerce.number().int().positive(),
});

// Crear: Todos los campos son obligatorios

export const createLocationBodySchema = z
    .object({
        name: z.string().trim().min(1).max(100),
        address: z.string().trim().min(1).max(200),
    })
    .strict();

//Editar: todos los campos son opcionales pero debe existir al menos 1

export const updateLocationBodySchema = z
    .object({
        name: z.string().trim().min(1).max(100).optional(),
        address: z.string().trim().min(1).max(200).optional(),
    })
    .strict()
    .refine((d) => Object.keys(d).length > 0, {
        message: "Debes enviar al menos un campo para actualizar.",
    });

// Para futuro con búsqueda y listado por página

export const listLocationQuerySchema = z.object({
    search: z.string().trim().min(1).max(100).optional(),
    sortBy: z
        .enum(LOCATION_MANAGE_SORT_FIELDS)
        .optional()
        .describe("Campo de orden: idLocation, name, address o clientsCount."),
    sortOrder: z
        .enum(["asc", "desc"])
        .optional()
        .describe("Dirección del orden: asc o desc."),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
});
