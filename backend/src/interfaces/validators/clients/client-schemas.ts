import { z } from "zod";
import {
    CLIENT_ENROLLMENT_SORT_FIELDS,
    CLIENT_SORT_FIELDS,
} from "../../../application/gateways/clients/client-gateway.js";
import { ENROLLMENT_STATES } from "../../../domain/entities/enrollments/enrollment-state.js";
import { GENDERS } from "../../../domain/entities/users/gender.js";
import { booleanQuery } from "../programs/program-schemas.js";

export const clientIdParamsSchema = z.object({
    id: z.coerce.number().int().positive(),
});

export const clientProgramParamsSchema = z.object({
    id: z.coerce.number().int().positive(),
    programId: z.coerce.number().int().positive(),
});

export const listClientsQuerySchema = z
    .object({
        search: z.string().trim().min(1).max(100).optional(),
        locationId: z.coerce.number().int().positive().optional(),
        programId: z.coerce.number().int().positive().optional(),
        enrollmentState: z.enum(ENROLLMENT_STATES).optional(),
        gender: z.enum(GENDERS).optional(),
        minAge: z.coerce.number().int().min(0).optional(),
        maxAge: z.coerce.number().int().min(0).optional(),
        active: booleanQuery.optional(),
        sortBy: z.enum(CLIENT_SORT_FIELDS).optional(),
        sortOrder: z.enum(["asc", "desc"]).optional(),
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
    })
    .superRefine((data, ctx) => {
        if (data.minAge !== undefined && data.maxAge !== undefined && data.minAge > data.maxAge) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "minAge no puede ser mayor que maxAge",
                path: ["minAge"],
            });
        }
    });

export const clientProgramsQuerySchema = z.object({
    state: z.enum(ENROLLMENT_STATES).optional(),
    sortBy: z
        .enum(CLIENT_ENROLLMENT_SORT_FIELDS)
        .optional()
        .describe(
            "Campo de orden: programId, programName, programObjective, programActive, state o registrationDate.",
        ),
    sortOrder: z
        .enum(["asc", "desc"])
        .optional()
        .describe("Dirección del orden: asc o desc."),
});

export const changeEnrollmentStateBodySchema = z.object({
    state: z.enum(ENROLLMENT_STATES),
});
