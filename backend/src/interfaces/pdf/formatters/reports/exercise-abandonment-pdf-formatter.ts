import type { IPdfDocumentSpec } from "../../../../application/gateways/shared/pdf-document-generator.js";
import type { IExerciseAbandonmentReportResponse } from "../../../../application/models/reports/exercise-abandonment-report-response.js";
import {
    buildCommonMetadata,
    formatPdfDate,
    formatPdfRate,
    type IReportPdfContext,
    type IReportPdfFormatter,
} from "../../report-pdf-formatter.js";
import { formatProgramNames } from "../shared/pdf-format-helpers.js";

/** Formatea el reporte de ejercicios con mayor abandono a PDF. */
export class ExerciseAbandonmentPdfFormatter
    implements IReportPdfFormatter<IExerciseAbandonmentReportResponse>
{
    format(
        data: IExerciseAbandonmentReportResponse,
        context: IReportPdfContext,
    ): IPdfDocumentSpec {
        const monthsLabel =
            data.period.months === 1 ? "1 mes" : `${data.period.months} meses`;

        return {
            fileName: `reporte-abandono-ejercicios-${data.period.months}m.pdf`,
            title: "Reporte de Ejercicios con Mayor Abandono",
            subtitle: "Ranking de ejercicios con mayor tasa de abandono en rutinas asignadas activas.",
            metadata: buildCommonMetadata(
                context,
                [
                    {
                        label: "Período analizado",
                        value: `${monthsLabel} (corte ${formatPdfDate(data.period.cutoffDate)})`,
                    },
                ],
                { generatedAt: data.generatedAt },
            ),
            sections: [
                {
                    kind: "summary",
                    title: "Resumen general",
                    items: [
                        {
                            label: "Ejercicios analizados",
                            value: String(data.summary.exercisesAnalyzed),
                        },
                        {
                            label: "Asignaciones totales",
                            value: String(data.summary.assignments),
                        },
                        {
                            label: "Asignaciones abandonadas",
                            value: String(data.summary.abandonedAssignments),
                        },
                        {
                            label: "Tasa global de abandono",
                            value: formatPdfRate(data.summary.abandonmentRate),
                        },
                    ],
                },
                {
                    kind: "table",
                    title: "Ranking de abandono por ejercicio",
                    columns: [
                        { header: "#", align: "right", weight: 0.5 },
                        { header: "Ejercicio", weight: 2 },
                        { header: "Creador", weight: 1.5 },
                        { header: "Programas", weight: 2.2 },
                        { header: "Asignados", align: "right", weight: 0.9 },
                        { header: "Abandonos", align: "right", weight: 0.9 },
                        { header: "Tasa abandono", align: "right", weight: 1.1 },
                    ],
                    rows: data.exercises.map((ex) => [
                        String(ex.rank),
                        ex.name,
                        ex.creator.name,
                        formatProgramNames(ex.programs),
                        String(ex.assignedClients),
                        String(ex.abandonedClients),
                        formatPdfRate(ex.abandonmentRate),
                    ]),
                    emptyMessage: "No se registran ejercicios asignados en el período seleccionado.",
                },
            ],
        };
    }
}
