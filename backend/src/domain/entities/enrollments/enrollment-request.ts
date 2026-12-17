// Tipos de solicitud de inscripción a un programa.
// - ASIGNAR: el cliente pide inscribirse por primera vez.
// - REASIGNAR: el cliente pide volver a un programa del que había salido.
// - DESASIGNAR: el cliente pide la baja de un programa.
export const ENROLLMENT_REQUEST_TYPES = [
    "ASIGNAR",
    "REASIGNAR",
    "DESASIGNAR",
] as const;
export type EnrollmentRequestType = (typeof ENROLLMENT_REQUEST_TYPES)[number];

// Una fila pendiente del historial de solicitudes de inscripción a programas.
export interface IEnrollmentRequest {
    readonly id: number;
    readonly clientId: number;
    readonly clientName: string;
    readonly programId: number;
    readonly programName: string;
    // Fecha en que el cliente realizó la solicitud.
    readonly date: Date;
    readonly type: EnrollmentRequestType;
}
