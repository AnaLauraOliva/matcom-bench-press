import { z } from "zod";
import {
    ADJUSTMENT_REQUEST_STATES,
    ADJUSTMENT_REQUEST_TARGET_STATES,
} from "../../domain/entities/adjustment-request.js";

const positiveInt = z.number().int().positive();
const positiveId = z.coerce.number().int().positive();

const isoDateStart = z.iso
    .date()
    .transform((value) => new Date(`${value}T00:00:00.000Z`));

const isoDateEnd = z.iso
    .date()
    .transform((value) => new Date(`${value}T23:59:59.999Z`));

export const adjustmentRequestIdParamsSchema = z.object({
    id: positiveId,
});

export const createAdjustmentRequestBodySchema = z.object({
    routineId: positiveInt,
    trainerId: positiveInt,
    reason: z.string().trim().max(500).nullish(),
});

export const listAdjustmentRequestsQuerySchema = z
    .object({
        state: z.enum(ADJUSTMENT_REQUEST_STATES).optional(),
        routineId: positiveId.optional(),
        clientId: positiveId.optional(),
        trainerId: positiveId.optional(),
        dateFrom: isoDateStart.optional(),
        dateTo: isoDateEnd.optional(),
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(20),
    })
    .superRefine((data, ctx) => {
        if (
            data.dateFrom !== undefined &&
            data.dateTo !== undefined &&
            data.dateFrom > data.dateTo
        ) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "dateFrom no puede ser posterior a dateTo",
                path: ["dateFrom"],
            });
        }
    });

export const updateAdjustmentRequestStateBodySchema = z
    .object({
        state: z.enum(ADJUSTMENT_REQUEST_TARGET_STATES),
        newRoutineId: positiveInt.optional(),
        result: z.string().trim().max(500).nullish(),
    })
    .superRefine((data, ctx) => {
        if (data.state === "Aplicado") {
            if (data.newRoutineId === undefined) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message:
                        "Debes indicar newRoutineId cuando el estado es Aplicado.",
                    path: ["newRoutineId"],
                });
            }
            if (data.result !== undefined && data.result !== null) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message:
                        "No envíes result manualmente cuando el estado es Aplicado; se genera automáticamente como id_viejo->id_nuevo.",
                    path: ["result"],
                });
            }
            return;
        }

        if (data.newRoutineId !== undefined) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message:
                    "newRoutineId solo se debe enviar cuando el estado es Aplicado.",
                path: ["newRoutineId"],
            });
        }

        if (
            data.state !== "Rechazado" &&
            data.result !== undefined &&
            data.result !== null
        ) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message:
                    "result solo se puede enviar cuando el estado es Rechazado.",
                path: ["result"],
            });
        }
    });
