import type { IPdfDocumentGenerator } from "../../../application/gateways/shared/pdf-document-generator.js";
import { errorResponse } from "../../http/http-responses.js";
import type {
    IHttpController,
    IHttpRequest,
    IHttpResponse,
} from "../../http/http-types.js";
import type { IReportPdfFormatter } from "../../pdf/report-pdf-formatter.js";

function sanitizePdfFileName(rawName: string): string {
    const base = rawName
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^A-Za-z0-9._-]+/g, "-")
        .replace(/^-+|-+$/g, "");
    const safe = base.length > 0 ? base : "reporte";
    return safe.toLowerCase().endsWith(".pdf") ? safe : `${safe}.pdf`;
}

/**
 * Decorador HTTP que añade exportación a PDF (`?format=pdf`) a cualquier controlador
 * de reporte sin duplicar validaciones, permisos ni consultas.
 */
export class PdfExportControllerDecorator<T = unknown>
    implements IHttpController
{
    constructor(
        private readonly inner: IHttpController,
        private readonly formatter: IReportPdfFormatter<T>,
        private readonly pdfGenerator: IPdfDocumentGenerator,
    ) {}

    async handle(req: IHttpRequest): Promise<IHttpResponse> {
        const rawFormat = req.query.format;
        if (
            rawFormat !== undefined &&
            rawFormat !== "json" &&
            rawFormat !== "pdf"
        ) {
            return errorResponse(
                400,
                "INVALID_DATA",
                "Los datos enviados no son válidos.",
                [
                    {
                        field: "format",
                        message: "El formato debe ser 'json' o 'pdf'.",
                    },
                ],
            );
        }

        const response = await this.inner.handle(req);
        if (rawFormat !== "pdf" || response.status !== 200) {
            return response;
        }

        const spec = this.formatter.format(response.body as T, {
            params: req.params,
            query: req.query,
        });
        const pdfBytes = await this.pdfGenerator.generate(spec);
        const fileName = sanitizePdfFileName(spec.fileName);

        return {
            status: 200,
            binary: pdfBytes,
            headers: {
                "Content-Type": "application/pdf",
                "Content-Disposition": `attachment; filename="${fileName}"`,
                "Content-Length": String(pdfBytes.byteLength),
            },
        };
    }
}
