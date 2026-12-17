import type { IPdfDocumentSpec } from "../../../../application/gateways/shared/pdf-document-generator.js";
import type { IValidatorRoutinesResponse } from "../../../../application/models/validation/validator-routines-response.js";
import {
    buildCommonMetadata,
    formatPdfDate,
    type IReportPdfContext,
    type IReportPdfFormatter,
} from "../../report-pdf-formatter.js";
import {
    formatPdfStatus,
    formatProgramNames,
} from "../shared/pdf-format-helpers.js";

/** Formatea el historial de rutinas validadas por un validador a PDF. */
export class ValidatorRoutinesPdfFormatter
    implements IReportPdfFormatter<IValidatorRoutinesResponse>
{
    format(
        data: IValidatorRoutinesResponse,
        context: IReportPdfContext,
    ): IPdfDocumentSpec {
        const sections: IPdfDocumentSpec["sections"][number][] = [
            {
                kind: "summary",
                title: "Resumen de validaciones",
                items: [
                    { label: "Total validadas", value: String(data.summary.total) },
                    { label: "Aprobadas", value: String(data.summary.approved) },
                    { label: "Rechazadas", value: String(data.summary.rejected) },
                    {
                        label: "Total filtrado",
                        value: `${data.total} (pág. ${data.page}/${data.totalPages})`,
                    },
                ],
            },
            {
                kind: "table",
                title: "Detalle de rutinas validadas",
                columns: [
                    { header: "ID Val.", align: "right", weight: 0.7 },
                    { header: "Rutina", weight: 2 },
                    { header: "Programas", weight: 1.8 },
                    { header: "Estado", weight: 1 },
                    { header: "Fecha", weight: 1.1 },
                    { header: "Observaciones", weight: 2.2 },
                ],
                rows: data.validations.map((v) => [
                    String(v.validationId),
                    `${v.routineName} (#${v.routineId})`,
                    formatProgramNames(v.programs),
                    formatPdfStatus(v.state),
                    formatPdfDate(v.validationDate),
                    v.observations ?? "-",
                ]),
                emptyMessage: "No se encontraron validaciones registradas para los filtros indicados.",
            },
        ];

        if (data.summary.byMonth.length > 0) {
            sections.push({
                kind: "table",
                title: "Resumen mensual",
                columns: [
                    { header: "Mes", weight: 1.2 },
                    { header: "Aprobadas", align: "right", weight: 1 },
                    { header: "Rechazadas", align: "right", weight: 1 },
                ],
                rows: data.summary.byMonth.map((m) => [
                    m.month,
                    String(m.approved),
                    String(m.rejected),
                ]),
            });
        }

        return {
            fileName: `reporte-validaciones-validador-${data.validator.id}.pdf`,
            title: "Reporte de Rutinas Validadas",
            subtitle: "Historial de revisiones, aprobaciones y rechazos realizados por un revisor.",
            metadata: buildCommonMetadata(context, [
                {
                    label: "Validador",
                    value: data.validator.name ?? `#${data.validator.id}`,
                },
            ]),
            sections,
        };
    }
}
