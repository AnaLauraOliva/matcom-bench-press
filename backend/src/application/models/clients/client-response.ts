import type {
    ClientGender,
    IClientEnrollment,
    IClientLocation,
    IClientProgramEnrollment,
    IClientSummary,
} from "../../../domain/entities/clients/client-summary.js";

export interface IClientSummaryResponse {
    readonly clientId: number;
    readonly name: string;
    readonly email: string | null;
    readonly phone: string | null;
    readonly age: number;
    readonly gender: ClientGender;
    readonly location: IClientLocation;
    readonly active: boolean;
    readonly registerDate: Date;
    readonly enrolledProgramsCount: number;
    readonly activeProgramsCount: number;
    readonly enrollment: IClientEnrollment | null;
}
export interface IClientProgramEnrollmentResponse {
    readonly programId: number;
    readonly programName: string;
    readonly programObjective: string;
    readonly programActive: boolean;
    readonly state: string;
    readonly registrationDate: Date;
}

// Los datos de contacto solo salen para quien tiene permiso de verlos
export function toClientSummaryResponse(
    client: IClientSummary,
    canSeeContact: boolean,
): IClientSummaryResponse {
    return {
        clientId: client.clientId,
        name: client.name,
        email: canSeeContact ? client.email : null,
        phone: canSeeContact ? client.phone : null,
        age: client.age,
        gender: client.gender,
        location: { locationId: client.location.locationId, name: client.location.name },
        active: client.active,
        registerDate: client.registerDate,
        enrolledProgramsCount: client.enrolledProgramsCount,
        activeProgramsCount: client.activeProgramsCount,
        enrollment: client.enrollment
            ? {
                  programId: client.enrollment.programId,
                  state: client.enrollment.state,
                  registrationDate: client.enrollment.registrationDate,
              }
            : null,
    };
}
export function toClientProgramEnrollmentResponse(
    e: IClientProgramEnrollment,
): IClientProgramEnrollmentResponse {
    return {
        programId: e.programId,
        programName: e.programName,
        programObjective: e.programObjective,
        programActive: e.programActive,
        state: e.state,
        registrationDate: e.registrationDate,
    };
}
