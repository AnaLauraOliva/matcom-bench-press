import type { IPdfDocumentSpec } from "../../../../application/gateways/shared/pdf-document-generator.js";
import type { IRoutineComparisonResponse } from "../../../../application/models/routines/routine-comparison-response.js";
import {
    buildCommonMetadata,
    type IReportPdfContext,
    type IReportPdfFormatter,
} from "../../report-pdf-formatter.js";
import {
    formatDeclaredParameters,
    formatPdfBoolean,
    formatPdfStatus,
    formatProgramNames,
} from "../shared/pdf-format-helpers.js";

function findPercentage(
    entries: readonly { readonly routineId: number; readonly percentage: number }[],
    routineId: number,
): string {
    const found = entries.find((entry) => entry.routineId === routineId);
    return found === undefined ? "0%" : `${found.percentage}%`;
}

function findCriterionStatus(
    entries: readonly { readonly routineId: number; readonly status: string }[],
    routineId: number,
): string {
    const found = entries.find((entry) => entry.routineId === routineId);
    return found === undefined ? "-" : formatPdfStatus(found.status);
}

/** Formatea el reporte comparativo de estructura y balance entre rutinas a PDF. */
export class RoutineComparisonPdfFormatter
    implements IReportPdfFormatter<IRoutineComparisonResponse>
{
    format(
        data: IRoutineComparisonResponse,
        context: IReportPdfContext,
    ): IPdfDocumentSpec {
        const routineHeaders = data.routines.map((r) => `${r.name} (#${r.id})`);

        const sections: IPdfDocumentSpec["sections"][number][] = [
            {
                kind: "table",
                title: "Ranking de balance y parámetros declarados",
                columns: [
                    { header: "Rutina", weight: 2 },
                    { header: "Programas", weight: 1.6 },
                    { header: "Estado val.", weight: 1 },
                    { header: "Ejercicios", align: "right", weight: 0.9 },
                    { header: "Parámetros (F/Fl/C)", weight: 1.5 },
                    { header: "Criterios", align: "right", weight: 1 },
                    { header: "Balanceada", weight: 1 },
                ],
                rows: data.routines.map((r) => {
                    const pct = formatDeclaredParameters(r.declaredParameters);
                    return [
                        `${r.name} (#${r.id})`,
                        formatProgramNames(r.programs),
                        r.validationStatus ?? "Sin validar",
                        `${r.exerciseCount}/${r.declaredParameters.exercisesNumber}`,
                        `${pct.strength} / ${pct.flexibility} / ${pct.cardio}`,
                        `${r.balance.criteriaMet}/${r.balance.criteriaEvaluated}`,
                        formatPdfBoolean(r.balance.balanced),
                    ];
                }),
                emptyMessage: "No se proporcionaron rutinas para comparar.",
            },
            {
                kind: "table",
                title: "Comparativa por grupo muscular",
                columns: [
                    { header: "Grupo muscular", weight: 2 },
                    ...routineHeaders.map((header) => ({
                        header,
                        align: "right" as const,
                        weight: 1.1,
                    })),
                ],
                rows: data.comparison.muscleGroups.map((mg) => [
                    mg.name,
                    ...data.routines.map((r) =>
                        findPercentage(mg.percentages, r.id),
                    ),
                ]),
                emptyMessage: "Sin grupos musculares registrados.",
            },
            {
                kind: "table",
                title: "Comparativa por intensidad",
                columns: [
                    { header: "Intensidad", weight: 2 },
                    ...routineHeaders.map((header) => ({
                        header,
                        align: "right" as const,
                        weight: 1.1,
                    })),
                ],
                rows: data.comparison.intensities.map((item) => [
                    item.intensity,
                    ...data.routines.map((r) =>
                        findPercentage(item.percentages, r.id),
                    ),
                ]),
                emptyMessage: "Sin intensidades registradas.",
            },
            {
                kind: "table",
                title: "Evaluación de criterios de balance",
                columns: [
                    { header: "Criterio", weight: 2.2 },
                    ...routineHeaders.map((header) => ({
                        header,
                        weight: 1.1,
                    })),
                ],
                rows: data.comparison.criteria.map((criterion) => [
                    `${criterion.code} - ${criterion.name}`,
                    ...data.routines.map((r) =>
                        findCriterionStatus(criterion.results, r.id),
                    ),
                ]),
                emptyMessage: "Sin criterios evaluados.",
            },
        ];

        for (const routine of data.routines) {
            sections.push({
                kind: "table",
                title: `Detalle de criterios - ${routine.name} (#${routine.id})`,
                columns: [
                    { header: "Código", weight: 1 },
                    { header: "Criterio", weight: 1.8 },
                    { header: "Estado", weight: 1 },
                    { header: "Observación", weight: 2.8 },
                ],
                rows: routine.criteria.map((c) => [
                    c.code,
                    c.name,
                    formatPdfStatus(c.status),
                    c.message,
                ]),
            });
        }

        return {
            fileName: "reporte-comparacion-rutinas.pdf",
            title: "Reporte Comparativo de Rutinas",
            subtitle: "Comparación estructural por grupos musculares, intensidades y balance",
            metadata: buildCommonMetadata(context, [
                { label: "Rutinas comparadas", value: String(data.routines.length) },
            ]),
            sections,
        };
    }
}
