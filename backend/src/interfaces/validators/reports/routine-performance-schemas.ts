import { z } from "zod";
import {
    CLIENT_PERFORMANCE_SORT_FIELDS,
    EXERCISE_PERFORMANCE_SORT_FIELDS,
    INTENSITY_BREAKDOWN_SORT_FIELDS,
    ROUTINE_PERFORMANCE_SORT_FIELDS,
} from "../../../domain/entities/reports/routine-performance.js";

const positiveId = z.coerce.number().int().positive();
const sortOrderSchema = z.enum(["asc", "desc"]);

const isoDateStart = z.iso
    .date()
    .transform((value) => new Date(`${value}T00:00:00.000Z`));
const isoDateEnd = z.iso
    .date()
    .transform((value) => new Date(`${value}T23:59:59.999Z`));

/** Query de GET /api/report/routine-performance. */
export const routinePerformanceQuerySchema = z
    .object({
        routineId: positiveId
            .optional()
            .describe("Analiza específicamente esta rutina."),
        programId: positiveId
            .optional()
            .describe("Limita el reporte a las rutinas y sesiones de este programa."),
        clientId: positiveId
            .optional()
            .describe(
                "Filtra el desempeño de un cliente específico. Un CLIENT solo puede usar su propio id.",
            ),
        dateFrom: isoDateStart
            .optional()
            .describe("Primer día del rango de sesiones, inclusive (YYYY-MM-DD)."),
        dateTo: isoDateEnd
            .optional()
            .describe("Último día del rango de sesiones, inclusive (YYYY-MM-DD)."),
        sortBy: z
            .enum(ROUTINE_PERFORMANCE_SORT_FIELDS)
            .optional()
            .describe("Columna para ordenar las rutinas y la tabla comparativa."),
        sortOrder: sortOrderSchema
            .optional()
            .describe("Dirección del ordenamiento de rutinas: asc o desc."),
        clientSortBy: z
            .enum(CLIENT_PERFORMANCE_SORT_FIELDS)
            .optional()
            .describe("Columna para ordenar la tabla de clientes dentro de cada rutina."),
        clientSortOrder: sortOrderSchema
            .optional()
            .describe("Dirección del ordenamiento de clientes: asc o desc."),
        intensitySortBy: z
            .enum(INTENSITY_BREAKDOWN_SORT_FIELDS)
            .optional()
            .describe("Columna para ordenar la tabla por intensidad."),
        intensitySortOrder: sortOrderSchema
            .optional()
            .describe("Dirección del ordenamiento por intensidad: asc o desc."),
        exerciseSortBy: z
            .enum(EXERCISE_PERFORMANCE_SORT_FIELDS)
            .optional()
            .describe("Columna para ordenar los ejercicios dentro de cada intensidad."),
        exerciseSortOrder: sortOrderSchema
            .optional()
            .describe("Dirección del ordenamiento de ejercicios: asc o desc."),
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

export type RoutinePerformanceQuery = z.infer<typeof routinePerformanceQuerySchema>;
