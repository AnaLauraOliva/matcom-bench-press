import PDFDocument from "pdfkit";
import type {
    IPdfDocumentGenerator,
    IPdfDocumentSpec,
    IPdfKeyValueItem,
    IPdfSummarySection,
    IPdfTableColumn,
    IPdfTableSection,
} from "../../application/gateways/shared/pdf-document-generator.js";

const COLORS = {
    primary: "#004C4C",
    accent: "#00A699",
    surface: "#F5F9F8",
    mint: "#EAF5F3",
    border: "#DCE8E7",
    text: "#173F3D",
    muted: "#52716D",
    white: "#FFFFFF",
} as const;

const PAGE_MARGIN = 40;
const FOOTER_RESERVE = 30;
const CELL_PAD_X = 6;
const CELL_PAD_Y = 5;

function normalizePdfText(value: string): string {
    return value
        .replaceAll("→", "->")
        .replaceAll("←", "<-")
        .replace(/[\r\n]+/g, " ")
        .trim();
}

function chooseLayout(spec: IPdfDocumentSpec): "portrait" | "landscape" {
    let maxColumns = 0;
    for (const section of spec.sections) {
        if (section.kind === "table" && section.columns.length > maxColumns) {
            maxColumns = section.columns.length;
        }
    }
    return maxColumns > 6 ? "landscape" : "portrait";
}

function computeColumnWidths(
    columns: readonly IPdfTableColumn[],
    totalWidth: number,
): number[] {
    const weights = columns.map((col) =>
        col.weight !== undefined && col.weight > 0 ? col.weight : 1,
    );
    const sum = weights.reduce((acc, w) => acc + w, 0) || 1;
    return weights.map((w) => (w / sum) * totalWidth);
}

/** Adaptador de generación de documentos PDF basado en PDFKit. */
export class PdfKitDocumentGenerator implements IPdfDocumentGenerator {
    generate(spec: IPdfDocumentSpec): Promise<Uint8Array> {
        return new Promise((resolve, reject) => {
            const doc = new PDFDocument({
                size: "A4",
                layout: chooseLayout(spec),
                margin: PAGE_MARGIN,
                bufferPages: true,
                info: {
                    Title: normalizePdfText(spec.title),
                    Author: "MatCom Bench Press",
                },
            });

            const chunks: Buffer[] = [];
            doc.on("data", (chunk: Buffer) => chunks.push(chunk));
            doc.on("end", () => resolve(Buffer.concat(chunks)));
            doc.on("error", reject);

            try {
                this.renderDocument(doc, spec);
                this.stampPageFooters(doc);
                doc.end();
            } catch (error) {
                reject(error);
            }
        });
    }

    private renderDocument(
        doc: PDFKit.PDFDocument,
        spec: IPdfDocumentSpec,
    ): void {
        const contentWidth = doc.page.width - PAGE_MARGIN * 2;
        let y = PAGE_MARGIN;

        // Encabezado principal
        doc.font("Helvetica-Bold")
            .fontSize(9)
            .fillColor(COLORS.accent)
            .text("MATCOM BENCH PRESS", PAGE_MARGIN, y, { width: contentWidth });
        y += 14;

        doc.font("Helvetica-Bold")
            .fontSize(17)
            .fillColor(COLORS.primary)
            .text(normalizePdfText(spec.title), PAGE_MARGIN, y, {
                width: contentWidth,
            });
        y = doc.y + 4;

        if (spec.subtitle) {
            doc.font("Helvetica")
                .fontSize(10)
                .fillColor(COLORS.muted)
                .text(normalizePdfText(spec.subtitle), PAGE_MARGIN, y, {
                    width: contentWidth,
                });
            y = doc.y + 6;
        }

        // Metadatos / contexto estructurado (siempre con Generado primero)
        if (spec.metadata && spec.metadata.length > 0) {
            y = this.renderMetadataBadges(doc, spec.metadata, y, contentWidth);
        }

        // Línea divisoria
        doc.moveTo(PAGE_MARGIN, y)
            .lineTo(PAGE_MARGIN + contentWidth, y)
            .lineWidth(1)
            .strokeColor(COLORS.border)
            .stroke();
        y += 14;

        for (const section of spec.sections) {
            if (section.kind === "summary") {
                y = this.renderSummary(doc, section, y, contentWidth);
            } else {
                y = this.renderTable(doc, section, y, contentWidth);
            }
        }
    }

    private renderMetadataBadges(
        doc: PDFKit.PDFDocument,
        items: readonly IPdfKeyValueItem[],
        startY: number,
        contentWidth: number,
    ): number {
        const badgeHeight = 18;
        const padX = 8;
        const gapX = 6;
        const gapY = 5;
        let x = PAGE_MARGIN;
        let y = startY;

        for (const item of items) {
            const labelText = `${normalizePdfText(item.label)}: `;
            const valueText = normalizePdfText(item.value);

            doc.font("Helvetica-Bold").fontSize(8);
            const labelWidth = doc.widthOfString(labelText);
            doc.font("Helvetica").fontSize(8);
            const valueWidth = doc.widthOfString(valueText);

            const maxValueWidth = Math.max(
                20,
                contentWidth - padX * 2 - labelWidth,
            );
            const clampedValueWidth = Math.min(valueWidth, maxValueWidth);
            const badgeWidth = Math.min(
                contentWidth,
                padX * 2 + labelWidth + clampedValueWidth + 2,
            );

            if (x > PAGE_MARGIN && x + badgeWidth > PAGE_MARGIN + contentWidth) {
                x = PAGE_MARGIN;
                y += badgeHeight + gapY;
            }

            doc.roundedRect(x, y, badgeWidth, badgeHeight, 4).fillAndStroke(
                COLORS.surface,
                COLORS.border,
            );

            const textY = y + 5;
            doc.font("Helvetica-Bold")
                .fontSize(8)
                .fillColor(COLORS.primary)
                .text(labelText, x + padX, textY, { lineBreak: false });

            doc.font("Helvetica")
                .fontSize(8)
                .fillColor(COLORS.text)
                .text(valueText, x + padX + labelWidth, textY, {
                    width: clampedValueWidth + 2,
                    ellipsis: true,
                    lineBreak: false,
                });

            x += badgeWidth + gapX;
        }

        return y + badgeHeight + 10;
    }

    private renderSummary(
        doc: PDFKit.PDFDocument,
        section: IPdfSummarySection,
        startY: number,
        contentWidth: number,
    ): number {
        let y = startY;
        const pageBottom = doc.page.height - PAGE_MARGIN - FOOTER_RESERVE;

        if (y + 65 > pageBottom) {
            doc.addPage();
            y = PAGE_MARGIN;
        }

        if (section.title) {
            doc.font("Helvetica-Bold")
                .fontSize(11)
                .fillColor(COLORS.primary)
                .text(normalizePdfText(section.title), PAGE_MARGIN, y, {
                    width: contentWidth,
                });
            y = doc.y + 6;
        }

        if (section.items.length === 0) return y + 8;

        const cols = Math.min(4, section.items.length);
        const gap = 8;
        const cardWidth = (contentWidth - gap * (cols - 1)) / cols;
        for (let i = 0; i < section.items.length; i += cols) {
            const rowItems = section.items.slice(i, i + cols);
            const measured = rowItems.map((item) => {
                const labelText = normalizePdfText(item.label);
                const valueText = normalizePdfText(item.value);
                const valueFontSize = valueText.length > 22 ? 9.5 : 11;

                doc.font("Helvetica").fontSize(7.5);
                const labelHeight = Math.max(
                    10,
                    doc.heightOfString(labelText, { width: cardWidth - 16 }),
                );

                doc.font("Helvetica-Bold").fontSize(valueFontSize);
                const valueHeight = Math.max(
                    13,
                    doc.heightOfString(valueText, { width: cardWidth - 16 }),
                );

                const totalHeight = Math.max(
                    42,
                    7 + labelHeight + 4 + valueHeight + 8,
                );
                return {
                    labelText,
                    valueText,
                    valueFontSize,
                    labelHeight,
                    totalHeight,
                };
            });

            const rowCardHeight = Math.max(
                42,
                ...measured.map((m) => m.totalHeight),
            );

            if (y + rowCardHeight > pageBottom) {
                doc.addPage();
                y = PAGE_MARGIN;
            }

            for (let col = 0; col < rowItems.length; col += 1) {
                const m = measured[col]!;
                const x = PAGE_MARGIN + col * (cardWidth + gap);

                doc.roundedRect(x, y, cardWidth, rowCardHeight, 5)
                    .fillAndStroke(COLORS.surface, COLORS.border);

                doc.font("Helvetica")
                    .fontSize(7.5)
                    .fillColor(COLORS.muted)
                    .text(m.labelText, x + 8, y + 7, {
                        width: cardWidth - 16,
                    });

                doc.font("Helvetica-Bold")
                    .fontSize(m.valueFontSize)
                    .fillColor(COLORS.primary)
                    .text(m.valueText, x + 8, y + 7 + m.labelHeight + 4, {
                        width: cardWidth - 16,
                    });
            }
            y += rowCardHeight + 8;
        }

        return y + 6;
    }

    private renderTable(
        doc: PDFKit.PDFDocument,
        section: IPdfTableSection,
        startY: number,
        contentWidth: number,
    ): number {
        let y = startY;
        const pageBottom = doc.page.height - PAGE_MARGIN - FOOTER_RESERVE;

        if (y + 75 > pageBottom) {
            doc.addPage();
            y = PAGE_MARGIN;
        }

        if (section.title) {
            doc.font("Helvetica-Bold")
                .fontSize(11)
                .fillColor(COLORS.primary)
                .text(normalizePdfText(section.title), PAGE_MARGIN, y, {
                    width: contentWidth,
                });
            y = doc.y + 2;
        }

        if (section.subtitle) {
            doc.font("Helvetica")
                .fontSize(8.5)
                .fillColor(COLORS.muted)
                .text(normalizePdfText(section.subtitle), PAGE_MARGIN, y, {
                    width: contentWidth,
                });
            y = doc.y + 4;
        }

        y += 4;

        if (section.rows.length === 0) {
            if (y + 38 > pageBottom) {
                doc.addPage();
                y = PAGE_MARGIN;
            }
            doc.roundedRect(PAGE_MARGIN, y, contentWidth, 28, 4)
                .fillAndStroke(COLORS.surface, COLORS.border);
            doc.font("Helvetica")
                .fontSize(9)
                .fillColor(COLORS.muted)
                .text(
                    normalizePdfText(
                        section.emptyMessage ??
                            "No hay datos disponibles para los filtros aplicados.",
                    ),
                    PAGE_MARGIN + 10,
                    y + 9,
                    { width: contentWidth - 20 },
                );
            return y + 38;
        }

        const widths = computeColumnWidths(section.columns, contentWidth);

        const drawHeader = (headerY: number): number => {
            doc.font("Helvetica-Bold").fontSize(8);
            let maxHeaderHeight = 18;
            for (let c = 0; c < section.columns.length; c += 1) {
                const col = section.columns[c]!;
                const h = doc.heightOfString(normalizePdfText(col.header), {
                    width: widths[c]! - CELL_PAD_X * 2,
                });
                maxHeaderHeight = Math.max(maxHeaderHeight, h + CELL_PAD_Y * 2);
            }

            doc.rect(PAGE_MARGIN, headerY, contentWidth, maxHeaderHeight).fill(
                COLORS.primary,
            );

            let x = PAGE_MARGIN;
            doc.font("Helvetica-Bold").fontSize(8).fillColor(COLORS.white);
            for (let c = 0; c < section.columns.length; c += 1) {
                const col = section.columns[c]!;
                const colWidth = widths[c]!;
                doc.text(
                    normalizePdfText(col.header),
                    x + CELL_PAD_X,
                    headerY + CELL_PAD_Y,
                    {
                        width: colWidth - CELL_PAD_X * 2,
                        align: col.align ?? "left",
                    },
                );
                x += colWidth;
            }
            return headerY + maxHeaderHeight;
        };

        y = drawHeader(y);

        for (let r = 0; r < section.rows.length; r += 1) {
            const row = section.rows[r]!;
            doc.font("Helvetica").fontSize(8);

            let rowHeight = 18;
            for (let c = 0; c < section.columns.length; c += 1) {
                const cellText = normalizePdfText(row[c] ?? "");
                const h = doc.heightOfString(cellText, {
                    width: widths[c]! - CELL_PAD_X * 2,
                });
                rowHeight = Math.max(rowHeight, h + CELL_PAD_Y * 2);
            }

            if (y + rowHeight > pageBottom) {
                doc.addPage();
                y = drawHeader(PAGE_MARGIN);
                doc.font("Helvetica").fontSize(8);
            }

            const bg = r % 2 === 1 ? COLORS.surface : COLORS.white;
            doc.rect(PAGE_MARGIN, y, contentWidth, rowHeight).fill(bg);

            doc.moveTo(PAGE_MARGIN, y + rowHeight)
                .lineTo(PAGE_MARGIN + contentWidth, y + rowHeight)
                .lineWidth(0.5)
                .strokeColor(COLORS.border)
                .stroke();

            let x = PAGE_MARGIN;
            doc.fillColor(COLORS.text);
            for (let c = 0; c < section.columns.length; c += 1) {
                const col = section.columns[c]!;
                const colWidth = widths[c]!;
                doc.text(
                    normalizePdfText(row[c] ?? ""),
                    x + CELL_PAD_X,
                    y + CELL_PAD_Y,
                    {
                        width: colWidth - CELL_PAD_X * 2,
                        align: col.align ?? "left",
                    },
                );
                x += colWidth;
            }

            y += rowHeight;
        }

        return y + 12;
    }

    private stampPageFooters(doc: PDFKit.PDFDocument): void {
        const range = doc.bufferedPageRange();
        const total = range.count;
        for (let i = 0; i < total; i += 1) {
            doc.switchToPage(range.start + i);
            const footerY = doc.page.height - 24;
            const contentWidth = doc.page.width - PAGE_MARGIN * 2;
            const prevBottomMargin = doc.page.margins.bottom;
            // PDFKit agrega páginas si se escribe por debajo de margins.bottom aun con lineBreak=false.
            doc.page.margins.bottom = 0;

            try {
                doc.font("Helvetica")
                    .fontSize(7.5)
                    .fillColor(COLORS.muted)
                    .text(
                        "MatCom Bench Press - Reporte PDF",
                        PAGE_MARGIN,
                        footerY,
                        {
                            width: contentWidth / 2,
                            lineBreak: false,
                        },
                    )
                    .text(
                        `Página ${i + 1} de ${total}`,
                        PAGE_MARGIN + contentWidth / 2,
                        footerY,
                        {
                            width: contentWidth / 2,
                            align: "right",
                            lineBreak: false,
                        },
                    );
            } finally {
                doc.page.margins.bottom = prevBottomMargin;
            }
        }
    }
}
