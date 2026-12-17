import { z } from "zod";
import {
    PROGRESS_CLIENT_SORT_FIELDS,
    PROGRESS_MONTH_SORT_FIELDS,
    PROGRESS_PROGRAM_SORT_FIELDS,
    PROGRESS_ROUTINE_SORT_FIELDS,
    PROGRESS_SESSION_SORT_FIELDS,
} from "../../../domain/entities/reports/progress-report.js";

const positiveId = z.coerce.number().int().positive();
const sortOrderSchema = z.enum(["asc", "desc"]);

const isoDateStart = z.iso
    .date()
    .transform((value) => new Date(`${value}T00:00:00.000Z`));
const isoDateEnd = z.iso
    .date()
    .transform((value) => new Date(`${value}T23:59:59.999Z`));

// Query de GET /api/report/progress
export const progressReportQuerySchema = z
    .object({
        clientId: positiveId
            .optional()
            .describe(
                "Cliente cuyo progreso se consulta. Un CLIENT solo puede usar su propio id.",
            ),
        programId: positiveId
            .optional()
            .describe("Limita a las sesiones de rutinas de este programa."),
        routineId: positiveId
            .optional()
            .describe("Limita a las sesiones de esta rutina."),
        dateFrom: isoDateStart
            .optional()
            .describe("Primer día del rango, inclusive (YYYY-MM-DD)."),
        dateTo: isoDateEnd
            .optional()
            .describe("Último día del rango, inclusive (YYYY-MM-DD)."),
        recentLimit: z.coerce
            .number()
            .int()
            .min(1)
            .max(50)
            .default(10)
            .describe(
                "Cantidad de sesiones recientes incluidas en la tabla de actividad.",
            ),
        programSortBy: z
            .enum(PROGRESS_PROGRAM_SORT_FIELDS)
            .optional()
            .describe("Columna para ordenar la tabla de programas."),
        programSortOrder: sortOrderSchema
            .optional()
            .describe("Dirección del ordenamiento de programas: asc o desc."),
        routineSortBy: z
            .enum(PROGRESS_ROUTINE_SORT_FIELDS)
            .optional()
            .describe("Columna para ordenar la tabla de rutinas."),
        routineSortOrder: sortOrderSchema
            .optional()
            .describe("Dirección del ordenamiento de rutinas: asc o desc."),
        clientSortBy: z
            .enum(PROGRESS_CLIENT_SORT_FIELDS)
            .optional()
            .describe("Columna para ordenar la tabla de clientes."),
        clientSortOrder: sortOrderSchema
            .optional()
            .describe("Dirección del ordenamiento de clientes: asc o desc."),
        monthSortBy: z
            .enum(PROGRESS_MONTH_SORT_FIELDS)
            .optional()
            .describe("Columna para ordenar la evolución mensual."),
        monthSortOrder: sortOrderSchema
            .optional()
            .describe("Dirección del ordenamiento mensual: asc o desc."),
        sessionSortBy: z
            .enum(PROGRESS_SESSION_SORT_FIELDS)
            .optional()
            .describe("Columna para ordenar la actividad reciente."),
        sessionSortOrder: sortOrderSchema
            .optional()
            .describe(
                "Dirección del ordenamiento de actividad reciente: asc o desc.",
            ),
    })
    .superRefine((data, ctx) => {
        if (
            data.dateFrom !== undefined &&
            data.dateTo !== undefined &&
            data.dateFrom > data.dateTo
        ) {
            ctx.addIssue({
                code: "custom",
                message: "dateFrom no puede ser posterior a dateTo",
                path: ["dateFrom"],
            });
        }
    });

export type ProgressReportQuery = z.infer<typeof progressReportQuerySchema>;
