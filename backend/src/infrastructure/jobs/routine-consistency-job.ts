import type {
    IRoutineConsistencyReport,
    RoutineConsistencyService,
} from "../../application/services/routines/routine-consistency-service.js";

export interface IRoutineConsistencyLogger {
    info(message: string): void;
    error(message: string, error?: unknown): void;
}

const DEFAULT_LOGGER: IRoutineConsistencyLogger = {
    info: (message) => console.log(message),
    error: (message, error) =>
        console.error(error === undefined ? message : message, error),
};

// Ejecuta la reconciliación entre PostgreSQL y MongoDB cada cierto tiempo.
// Es una red de seguridad: aunque un flujo de borrado olvide limpiar MongoDB o
// alguien elimine una rutina directamente en PostgreSQL, los documentos
// huérfanos terminan eliminándose sin intervención manual.
export class RoutineConsistencyJob {
    private timer: ReturnType<typeof setInterval> | null = null;

    constructor(
        private readonly service: RoutineConsistencyService,
        private readonly intervalSeconds: number,
        private readonly logger: IRoutineConsistencyLogger = DEFAULT_LOGGER,
    ) {}

    async runOnce(): Promise<IRoutineConsistencyReport> {
        const report = await this.service.run({ deleteOrphans: true });

        if (report.deletedStructureIds.length > 0) {
            this.logger.info(
                `[consistencia] Se eliminaron ${report.deletedStructureIds.length} ` +
                    `estructuras huérfanas en MongoDB: ${report.deletedStructureIds.join(", ")}`,
            );
        }
        if (report.missingStructureIds.length > 0) {
            this.logger.error(
                `[consistencia] Hay ${report.missingStructureIds.length} rutinas sin ` +
                    `estructura en MongoDB: ${report.missingStructureIds.join(", ")}`,
            );
        }

        return report;
    }

    start(): void {
        if (this.intervalSeconds <= 0 || this.timer !== null) return;

        // Se ejecuta una vez al arrancar para corregir lo que haya quedado de
        // una ejecución anterior y luego cada intervalo configurado.
        void this.runOnce().catch((error) => {
            this.logger.error(
                "[consistencia] Falló la reconciliación inicial entre PostgreSQL y MongoDB.",
                error,
            );
        });

        this.timer = setInterval(() => {
            void this.runOnce().catch((error) => {
                this.logger.error(
                    "[consistencia] Falló una reconciliación periódica entre PostgreSQL y MongoDB.",
                    error,
                );
            });
        }, this.intervalSeconds * 1000);
        // No mantiene vivo el proceso por sí solo (el servidor HTTP ya lo hace).
        this.timer.unref?.();
    }

    stop(): void {
        if (this.timer === null) return;
        clearInterval(this.timer);
        this.timer = null;
    }
}
