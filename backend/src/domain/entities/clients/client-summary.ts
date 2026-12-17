import { GENDERS } from "../users/gender.js";

export type ClientGender = (typeof GENDERS)[number];

export interface IClientLocation {
    readonly locationId: number;
    readonly name: string;
}

// Inscripción de un cliente en un programa
export interface IClientEnrollment {
    readonly programId: number;
    readonly state: string;
    readonly registrationDate: Date;
}

// Inscripción con los datos del programa (para "programas de un cliente")
export interface IClientProgramEnrollment extends IClientEnrollment {
    readonly programName: string;
    readonly programObjective: string;
    readonly programActive: boolean;
}

// Cliente tal como se lista
export interface IClientSummary {
    readonly clientId: number;
    readonly name: string;
    readonly email: string;
    readonly phone: string | null;
    readonly age: number;
    readonly gender: ClientGender;
    readonly location: IClientLocation;
    readonly active: boolean;
    readonly registerDate: Date;
    // Inscripciones visibles para quien consulta (un entrenador solo ve las de sus programas)
    readonly enrolledProgramsCount: number;
    readonly activeProgramsCount: number;
    // Inscripción en el programa filtrado; null si no se filtró por programa
    readonly enrollment: IClientEnrollment | null;
}
