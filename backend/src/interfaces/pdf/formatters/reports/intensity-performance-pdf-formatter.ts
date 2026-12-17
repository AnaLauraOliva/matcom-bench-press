import type { IPdfDocumentSpec } from "../../../../application/gateways/shared/pdf-document-generator.js";
import type { IIntensityPerformanceResponse } from "../../../../application/models/reports/intensity-performance-response.js";
import {
    buildCommonMetadata,
    formatPdfRate,
    type IReportPdfContext,
    type IReportPdfFormatter,
} from "../../report-pdf-formatter.js";
import { formatPdfCorrelation } from "../shared/pdf-format-helpers.js";

/** Formatea el reporte de correlación entre intensidad de ejercicios y desempeño del cliente. */
export class IntensityPerformancePdfFormatter
    implements IReportPdfFormatter<IIntensityPerformanceResponse>
{
    format(
        data: IIntensityPerformanceResponse,
        context: IReportPdfContext,
    ): IPdfDocumentSpec {
        const sections: IPdfDocumentSpec["sections"][number][] = [
            {
                kind: "table",
                title: "Comparativa entre programas",
                columns: [
                    { header: "Programa", weight: 2.2 },
                    { header: "Sesiones", align: "right", weight: 0.9 },
                    { header: "Clientes", align: "right", weight: 0.9 },
                    { header: "Correlación (r)", align: "right", weight: 1.1 },
                    { header: "Fuerza", weight: 1.4 },
                ],
                rows: data.comparison.map((c) => [
                    c.programName,
                    String(c.sessions),
                    String(c.clients),
                    formatPdfCorrelation(c.coefficient),
                    c.strength ?? "Sin datos",
                ]),
                emptyMessage: "No hay programas con datos suficientes para el análisis.",
            },
        ];

        for (const program of data.programs) {
            const corr = program.correlation;
            sections.push(
                {
                    kind: "summary",
                    title: `Programa: ${program.programName}`,
                    items: [
                        { label: "Sesiones", value: String(program.sessions) },
                        { label: "Clientes", value: String(program.clients) },
                        {
                            label: "Coeficiente (r)",
                            value: formatPdfCorrelation(corr.coefficient),
                        },
                        {
                            label: "Fuerza / Dirección",
                            value:
                                corr.strength && corr.direction
                                    ? `${corr.strength} (${corr.direction})`
                                    : "Sin datos",
                        },
                        { label: "Puntos evaluados", value: String(corr.dataPoints) },
                        { label: "Interpretación", value: corr.explanation },
                    ],
                },
                {
                    kind: "table",
                    title: `Desempeño por intensidad - ${program.programName}`,
                    columns: [
                        { header: "Intensidad", weight: 1.4 },
                        { header: "Nivel", align: "right", weight: 0.7 },
                        { header: "Clientes", align: "right", weight: 0.8 },
                        { header: "Planificados", align: "right", weight: 1 },
                        { header: "Completados", align: "right", weight: 1 },
                        { header: "Desempeño prom.", align: "right", weight: 1.2 },
                    ],
                    rows: program.byIntensity.map((row) => [
                        row.intensity,
                        String(row.level),
                        String(row.clients),
                        String(row.plannedExercises),
                        String(row.completedExercises),
                        formatPdfRate(row.averagePerformance),
                    ]),
                    emptyMessage: "Sin ejecuciones por intensidad en este programa.",
                },
            );

            if (program.points.length > 0) {
                sections.push({
                    kind: "table",
                    title: `Detalle por cliente - ${program.programName}`,
                    columns: [
                        { header: "Cliente", weight: 2 },
                        { header: "Intensidad", weight: 1.4 },
                        { header: "Nivel", align: "right", weight: 0.7 },
                        { header: "Desempeño", align: "right", weight: 1.1 },
                    ],
                    rows: program.points.map((pt) => [
                        pt.clientName,
                        pt.intensity,
                        String(pt.level),
                        formatPdfRate(pt.performance),
                    ]),
                });
            }
        }

        return {
            fileName: "reporte-desempeno-intensidad.pdf",
            title: "Reporte de Desempeño vs Intensidad",
            subtitle: "Análisis de correlación entre nivel de intensidad y cumplimiento por programa",
            metadata: buildCommonMetadata(context, [
                { label: "Programas analizados", value: String(data.programs.length) },
            ]),
            sections,
        };
    }
}
