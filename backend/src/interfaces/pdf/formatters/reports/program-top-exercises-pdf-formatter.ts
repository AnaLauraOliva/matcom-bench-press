import type { IPdfDocumentSpec } from "../../../../application/gateways/shared/pdf-document-generator.js";
import type { IProgramTopExercisesResponse } from "../../../../application/models/reports/program-exercise-usage-response.js";
import {
    buildCommonMetadata,
    type IReportPdfContext,
    type IReportPdfFormatter,
} from "../../report-pdf-formatter.js";

/** Formatea el reporte de ejercicios más utilizados dentro de un programa a PDF. */
export class ProgramTopExercisesPdfFormatter
    implements IReportPdfFormatter<IProgramTopExercisesResponse>
{
    format(
        data: IProgramTopExercisesResponse,
        context: IReportPdfContext,
    ): IPdfDocumentSpec {
        const p = data.program;
        return {
            fileName: `reporte-ejercicios-frecuentes-programa-${p.programId}.pdf`,
            title: "Reporte de Ejercicios Más Frecuentes en Programa",
            subtitle: "Ranking de ejercicios más utilizados en las rutinas finales de un programa.",
            metadata: buildCommonMetadata(context, [
                { label: "Programa", value: p.name },
                { label: "Objetivo", value: p.objective },
                { label: "Estado", value: p.active ? "Activo" : "Inactivo" },
            ]),
            sections: [
                {
                    kind: "summary",
                    title: "Resumen del programa",
                    items: [
                        {
                            label: "Rutinas finales",
                            value: String(data.summary.totalFinalRoutines),
                        },
                        {
                            label: "Ejercicios distintos",
                            value: String(data.summary.distinctExercises),
                        },
                        {
                            label: "Usos totales",
                            value: String(data.summary.totalUses),
                        },
                        {
                            label: "Clientes inscritos",
                            value: String(p.enrolledClientsCount),
                        },
                    ],
                },
                {
                    kind: "table",
                    title: "Ranking de ejercicios más utilizados",
                    columns: [
                        { header: "#", align: "right", weight: 0.5 },
                        { header: "Ejercicio", weight: 2.2 },
                        { header: "Intensidad", weight: 1.1 },
                        { header: "Grupos musculares", weight: 2 },
                        { header: "Rutinas", align: "right", weight: 0.8 },
                        { header: "% Uso", align: "right", weight: 0.9 },
                    ],
                    rows: data.exercises.map((ex) => [
                        String(ex.rank),
                        ex.name,
                        ex.intensity,
                        ex.muscleGroups.map((mg) => mg.name).join(", ") || "-",
                        String(ex.routinesCount),
                        `${ex.usagePercentage}%`,
                    ]),
                    emptyMessage: "No se registran ejercicios en rutinas finales de este programa.",
                },
                {
                    kind: "table",
                    title: "Uso por intensidad",
                    columns: [
                        { header: "Intensidad", weight: 1.5 },
                        { header: "Ejercicios", align: "right", weight: 1 },
                        { header: "Usos", align: "right", weight: 1 },
                        { header: "% Participación", align: "right", weight: 1.2 },
                    ],
                    rows: data.summary.usageByIntensity.map((u) => [
                        u.intensity,
                        String(u.exercises),
                        String(u.uses),
                        `${u.percentage}%`,
                    ]),
                    emptyMessage: "Sin datos por intensidad.",
                },
                {
                    kind: "table",
                    title: "Uso por grupo muscular",
                    columns: [
                        { header: "Grupo muscular", weight: 1.8 },
                        { header: "Ejercicios", align: "right", weight: 1 },
                        { header: "Usos", align: "right", weight: 1 },
                        { header: "% Participación", align: "right", weight: 1.2 },
                    ],
                    rows: data.summary.usageByMuscleGroup.map((u) => [
                        u.name,
                        String(u.exercises),
                        String(u.uses),
                        `${u.percentage}%`,
                    ]),
                    emptyMessage: "Sin datos por grupo muscular.",
                },
            ],
        };
    }
}
