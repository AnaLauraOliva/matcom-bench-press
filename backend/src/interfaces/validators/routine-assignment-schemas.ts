import { z } from "zod";
import { ASSIGNMENT_STATES } from "../../domain/entities/assignment-state.js";

const positiveId = z.coerce.number().int().positive();

// Cuerpo de POST /api/routines/:id/assignments
export const assignRoutineBodySchema = z.object({
    clientId: z.number().int().positive(),
});

// Parámetros de PATCH /api/routines/:id/assignments/:clientId
export const assignmentParamsSchema = z.object({
    id: positiveId,
    clientId: positiveId,
});

// Cuerpo de PATCH /api/routines/:id/assignments/:clientId
export const changeAssignmentStateBodySchema = z.object({
    state: z.enum(ASSIGNMENT_STATES),
});

// Parámetros de GET /api/clients/:id/routines
export const clientRoutinesParamsSchema = z.object({ id: positiveId });

// Query de GET /api/clients/:id/routines
export const clientRoutinesQuerySchema = z.object({
    state: z.enum(ASSIGNMENT_STATES).optional(),
});
