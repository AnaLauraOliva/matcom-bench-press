import type { IPdfDocumentSpec } from "../../../../application/gateways/shared/pdf-document-generator.js";
import type { IAdjustmentPerformanceResponse } from "../../../../application/models/reports/adjustment-performance-response.js";
import {
    buildCommonMetadata,
    formatPdfRate,
    type IReportPdfContext,
    type IReportPdfFormatter,
} from "../../report-pdf-formatter.js";
import {
    formatPdfSignedRate,
    formatPdfStatus,
} from "../shared/pdf-format-helpers.js";

/** Formatea el reporte comparativo de desempeño tras solicitudes de ajuste respecto a la sede. */
export class AdjustmentPerformancePdfFormatter
    implements IReportPdfFormatter<IAdjustmentPerformanceResponse>
{
    format(
        data: IAdjustmentPerformanceResponse,
        context: IReportPdfContext,
    ): IPdfDocumentSpec {
        return {
            fileName: "reporte-desempeno-ajustes.pdf",
            title: "Reporte de Desempeño por Ajustes de Rutina",
            subtitle: "Comparativa de clientes con solicitudes de ajuste frente al promedio de su sede",
            metadata: buildCommonMetadata(context, [
                { label: "Registros evaluados", value: String(data.summary.total) },
            ]),
            sections: [
                {
                    kind: "summary",
                    title: "Resumen general",
                    items: [
                        { label: "Total registros", value: String(data.summary.total) },
                        { label: "Por encima de sede", value: String(data.summary.above) },
                        { label: "Igual a sede", value: String(data.summary.equal) },
                        { label: "Por debajo de sede", value: String(data.summary.below) },
                        { label: "Sin datos", value: String(data.summary.noData) },
                    ],
                },
                {
                    kind: "table",
                    title: "Comparativa por cliente vs sede",
                    columns: [
                        { header: "Cliente", weight: 1.6 },
                        { header: "Sede", weight: 1.3 },
                        { header: "Programa", weight: 1.5 },
                        { header: "Solic.", align: "right", weight: 0.7 },
                        { header: "Sesiones", align: "right", weight: 0.8 },
                        { header: "Prom. cliente", align: "right", weight: 1 },
                        { header: "Prom. sede", align: "right", weight: 1 },
                        { header: "Dif.", align: "right", weight: 0.9 },
                        { header: "Estado", weight: 1.1 },
                    ],
                    rows: data.rows.map((r) => [
                        r.clientName,
                        r.locationName,
                        r.programName,
                        String(r.adjustmentRequests),
                        String(r.clientSessions),
                        formatPdfRate(r.clientAverage),
                        formatPdfRate(r.locationAverage),
                        formatPdfSignedRate(r.difference),
                        formatPdfStatus(r.status),
                    ]),
                    emptyMessage: "No se encontraron clientes con solicitudes de ajuste para los filtros dados.",
                },
                {
                    kind: "table",
                    title: "Consolidado por sede y programa",
                    columns: [
                        { header: "Sede", weight: 1.6 },
                        { header: "Programa", weight: 1.8 },
                        { header: "Clientes ajust.", align: "right", weight: 1 },
                        { header: "Prom. ajustados", align: "right", weight: 1.1 },
                        { header: "Prom. sede", align: "right", weight: 1.1 },
                        { header: "Diferencia", align: "right", weight: 1 },
                    ],
                    rows: data.byLocationProgram.map((lp) => [
                        lp.locationName,
                        lp.programName,
                        String(lp.adjustedClients),
                        formatPdfRate(lp.adjustedAverage),
                        formatPdfRate(lp.locationAverage),
                        formatPdfSignedRate(lp.difference),
                    ]),
                    emptyMessage: "No hay registros consolidados por sede y programa.",
                },
            ],
        };
    }
}
