import type {
    IPdfDocumentSpec,
    IPdfTableSection,
} from "../../../../application/gateways/shared/pdf-document-generator.js";
import type {
    IProgressMetricsResponse,
    IProgressReportResponse,
} from "../../../../application/models/reports/progress-report-response.js";
import {
    buildCommonMetadata,
    formatPdfDate,
    formatPdfRate,
    type IReportPdfContext,
    type IReportPdfFormatter,
} from "../../report-pdf-formatter.js";

function buildMetricsTable<T extends IProgressMetricsResponse>(
    title: string,
    labelHeader: string,
    items: readonly T[],
    getLabel: (item: T) => string,
): IPdfTableSection {
    return {
        kind: "table",
        title,
        columns: [
            { header: labelHeader, weight: 2.2 },
            { header: "Sesiones", align: "right", weight: 0.9 },
            { header: "Min. totales", align: "right", weight: 1 },
            { header: "Dur. prom.", align: "right", weight: 1 },
            { header: "Cumplimiento", align: "right", weight: 1.1 },
            { header: "Completados", align: "right", weight: 1 },
            { header: "Planificados", align: "right", weight: 1 },
        ],
        rows: items.map((item) => [
            getLabel(item),
            String(item.sessions),
            String(item.totalMinutes),
            `${item.averageDurationMinutes} min`,
            formatPdfRate(item.averageCompletionRate),
            String(item.completedExercises),
            String(item.totalRoutineExercises),
        ]),
    };
}

/** Formatea el reporte de progreso y cumplimiento de entrenamientos a PDF. */
export class ProgressReportPdfFormatter
    implements IReportPdfFormatter<IProgressReportResponse>
{
    format(
        data: IProgressReportResponse,
        context: IReportPdfContext,
    ): IPdfDocumentSpec {
        const s = data.summary;
        const sections: IPdfDocumentSpec["sections"][number][] = [
            {
                kind: "summary",
                title: "Resumen general",
                items: [
                    { label: "Sesiones", value: String(s.sessions) },
                    { label: "Minutos totales", value: String(s.totalMinutes) },
                    {
                        label: "Duración promedio",
                        value: `${s.averageDurationMinutes} min`,
                    },
                    {
                        label: "Cumplimiento promedio",
                        value: formatPdfRate(s.averageCompletionRate),
                    },
                    {
                        label: "Ejercicios completados",
                        value: `${s.completedExercises} / ${s.totalRoutineExercises}`,
                    },
                    {
                        label: "Rango de sesiones",
                        value: `${formatPdfDate(s.firstSessionDate)} a ${formatPdfDate(s.lastSessionDate)}`,
                    },
                ],
            },
        ];

        if (data.byProgram.length > 0) {
            sections.push(
                buildMetricsTable(
                    "Desglose por programa",
                    "Programa",
                    data.byProgram,
                    (p) => p.programName,
                ),
            );
        }

        if (data.byRoutine.length > 0) {
            sections.push(
                buildMetricsTable(
                    "Desglose por rutina",
                    "Rutina",
                    data.byRoutine,
                    (r) => r.routineName,
                ),
            );
        }

        if (data.byMonth.length > 0) {
            sections.push(
                buildMetricsTable(
                    "Evolución mensual",
                    "Mes",
                    data.byMonth,
                    (m) => m.month,
                ),
            );
        }

        if (data.byClient.length > 0) {
            sections.push(
                buildMetricsTable(
                    "Desglose por cliente",
                    "Cliente",
                    data.byClient,
                    (c) => c.clientName,
                ),
            );
        }

        sections.push({
            kind: "table",
            title: "Sesiones recientes",
            columns: [
                { header: "ID", align: "right", weight: 0.6 },
                { header: "Fecha", weight: 1.1 },
                { header: "Cliente", weight: 1.8 },
                { header: "Rutina", weight: 2 },
                { header: "Duración", align: "right", weight: 0.9 },
                { header: "Cumpl.", align: "right", weight: 0.9 },
                { header: "Complet.", align: "right", weight: 0.8 },
                { header: "Ejecut.", align: "right", weight: 0.8 },
                { header: "Planif.", align: "right", weight: 0.8 },
            ],
            rows: data.recentSessions.map((session) => [
                String(session.id),
                formatPdfDate(session.date),
                session.clientName,
                session.routineName,
                `${session.durationMinutes} min`,
                formatPdfRate(session.completionRate),
                String(session.completedExercises),
                String(session.executedExercises),
                String(session.totalRoutineExercises),
            ]),
            emptyMessage: "No hay sesiones registradas para los filtros indicados.",
        });

        const scopeLabel = data.client
            ? `${data.client.name}`
            : "Consolidado según permisos";

        return {
            fileName: data.client
                ? `reporte-progreso-cliente-${data.client.id}.pdf`
                : "reporte-progreso-entrenamientos.pdf",
            title: "Reporte de Progreso de Entrenamientos",
            subtitle: "Consolidado de sesiones, duración y cumplimiento de ejercicios ejecutados.",
            metadata: buildCommonMetadata(
                context,
                [
                    {
                        label: data.client ? "Cliente" : "Alcance",
                        value: scopeLabel,
                    },
                ],
                { skipQueryKeys: data.client ? ["clientId"] : [] },
            ),
            sections,
        };
    }
}
