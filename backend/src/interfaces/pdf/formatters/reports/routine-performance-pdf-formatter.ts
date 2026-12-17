import type { IPdfDocumentSpec } from "../../../../application/gateways/shared/pdf-document-generator.js";
import type { IRoutinePerformanceResponse } from "../../../../application/models/reports/routine-performance-response.js";
import {
    buildCommonMetadata,
    formatPdfRate,
    type IReportPdfContext,
    type IReportPdfFormatter,
} from "../../report-pdf-formatter.js";
import {
    formatIntensityShareList,
    formatPdfSignedRate,
    formatPdfStatus,
    formatProgramNames,
} from "../shared/pdf-format-helpers.js";

/** Formatea el reporte de desempeño de clientes por rutina e intensidad a PDF. */
export class RoutinePerformancePdfFormatter
    implements IReportPdfFormatter<IRoutinePerformanceResponse>
{
    format(
        data: IRoutinePerformanceResponse,
        context: IReportPdfContext,
    ): IPdfDocumentSpec {
        const s = data.summary;
        const sections: IPdfDocumentSpec["sections"][number][] = [
            {
                kind: "summary",
                title: "Resumen general",
                items: [
                    { label: "Rutinas analizadas", value: String(s.totalRoutines) },
                    { label: "Sesiones totales", value: String(s.totalSessions) },
                    { label: "Clientes distintos", value: String(s.totalClients) },
                    {
                        label: "Finalización promedio",
                        value: formatPdfRate(s.averageCompletionRate),
                    },
                    {
                        label: "Por intensidad",
                        value: formatIntensityShareList(s.byIntensity),
                    },
                ],
            },
            {
                kind: "table",
                title: "Comparativa entre rutinas",
                columns: [
                    { header: "Rutina", weight: 2 },
                    { header: "Programas", weight: 1.8 },
                    { header: "Sesiones", align: "right", weight: 0.8 },
                    { header: "Clientes", align: "right", weight: 0.8 },
                    { header: "Ejercicios", align: "right", weight: 0.8 },
                    { header: "Finalización", align: "right", weight: 1 },
                    { header: "Tasas por intensidad", weight: 2.2 },
                ],
                rows: data.comparison.map((row) => [
                    row.routineName,
                    formatProgramNames(row.programs),
                    String(row.sessions),
                    String(row.clientCount),
                    String(row.exerciseCount),
                    formatPdfRate(row.averageCompletionRate),
                    formatIntensityShareList(row.byIntensity),
                ]),
                emptyMessage: "No se encontraron rutinas con datos para los filtros indicados.",
            },
        ];

        for (const routine of data.routines) {
            sections.push({
                kind: "summary",
                title: `Rutina: ${routine.routineName}`,
                items: [
                    {
                        label: "Programas",
                        value: formatProgramNames(routine.programs),
                    },
                    { label: "Sesiones", value: String(routine.sessions) },
                    { label: "Clientes", value: String(routine.clientCount) },
                    {
                        label: "Finalización promedio",
                        value: formatPdfRate(routine.averageCompletionRate),
                    },
                ],
            });

            sections.push({
                kind: "table",
                title: `Desglose por intensidad - ${routine.routineName}`,
                columns: [
                    { header: "Intensidad", weight: 1.2 },
                    { header: "Nivel", align: "right", weight: 0.6 },
                    { header: "Ej. en rutina", align: "right", weight: 0.9 },
                    { header: "Planificados", align: "right", weight: 1 },
                    { header: "Completados", align: "right", weight: 1 },
                    { header: "Tasa finaliz.", align: "right", weight: 1 },
                    { header: "Ejercicios incluidos", weight: 2.6 },
                ],
                rows: routine.byIntensity.map((b) => [
                    b.intensity,
                    String(b.level),
                    String(b.routineExercises),
                    String(b.plannedExecutions),
                    String(b.completedExecutions),
                    formatPdfRate(b.completionRate),
                    b.exercises.length > 0
                        ? b.exercises
                              .map((e) => `${e.exerciseName} (${formatPdfRate(e.completionRate)})`)
                              .join(", ")
                        : "-",
                ]),
                emptyMessage: "Sin ejecuciones registradas por intensidad.",
            });

            sections.push({
                kind: "table",
                title: `Desempeño por cliente - ${routine.routineName}`,
                columns: [
                    { header: "Cliente", weight: 1.8 },
                    { header: "Sesiones", align: "right", weight: 0.8 },
                    { header: "Planif.", align: "right", weight: 0.8 },
                    { header: "Complet.", align: "right", weight: 0.8 },
                    { header: "Finalización", align: "right", weight: 1 },
                    { header: "Dif. vs rutina", align: "right", weight: 1 },
                    { header: "Estado", weight: 1 },
                    { header: "Por intensidad", weight: 2.2 },
                ],
                rows: routine.clients.map((c) => [
                    c.clientName,
                    String(c.sessions),
                    String(c.plannedExercises),
                    String(c.completedExercises),
                    formatPdfRate(c.averageCompletionRate),
                    formatPdfSignedRate(c.differenceFromRoutineAverage),
                    formatPdfStatus(c.status),
                    formatIntensityShareList(c.byIntensity),
                ]),
                emptyMessage: "No hay clientes con sesiones registradas para esta rutina.",
            });
        }

        return {
            fileName: "reporte-desempeno-rutinas.pdf",
            title: "Reporte de Desempeño por Rutina e Intensidad",
            subtitle: "Comparativa de tasas de finalización por rutina, intensidad y cliente",
            metadata: buildCommonMetadata(context, [
                { label: "Rutinas evaluadas", value: String(s.totalRoutines) },
            ]),
            sections,
        };
    }
}
