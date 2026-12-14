export interface IPdfKeyValueItem {
    readonly label: string;
    readonly value: string;
}

export interface IPdfTableColumn {
    readonly header: string;
    readonly align?: "left" | "right" | "center" | undefined;
    /** Peso relativo para repartir el ancho disponible entre columnas (por defecto 1). */
    readonly weight?: number | undefined;
}

export interface IPdfSummarySection {
    readonly kind: "summary";
    readonly title?: string | undefined;
    readonly items: readonly IPdfKeyValueItem[];
}

export interface IPdfTableSection {
    readonly kind: "table";
    readonly title?: string | undefined;
    readonly subtitle?: string | undefined;
    readonly columns: readonly IPdfTableColumn[];
    readonly rows: readonly (readonly string[])[];
    readonly emptyMessage?: string | undefined;
}

export type PdfSection = IPdfSummarySection | IPdfTableSection;

/** Especificación independiente de infraestructura para renderizar un reporte en PDF. */
export interface IPdfDocumentSpec {
    readonly fileName: string;
    readonly title: string;
    readonly subtitle?: string | undefined;
    readonly metadata?: readonly IPdfKeyValueItem[] | undefined;
    readonly sections: readonly PdfSection[];
}

/** Puerto para generar documentos PDF binarios a partir de una especificación tabular/resumen. */
export interface IPdfDocumentGenerator {
    generate(spec: IPdfDocumentSpec): Promise<Uint8Array>;
}
