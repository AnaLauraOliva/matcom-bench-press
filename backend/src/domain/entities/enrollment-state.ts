// Estados posibles de la inscripción de un cliente en un programa ("baja" = Inactivo)
export const ENROLLMENT_STATES = ["Activo", "Inactivo", "Completado"] as const;
export type EnrollmentState = (typeof ENROLLMENT_STATES)[number];
