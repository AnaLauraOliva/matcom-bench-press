import {
    IMuscleGroup,
} from "../../domain/entities/program-detail.js";

export interface INewProgramData {
    readonly name: string;
    readonly objective: string;
    readonly description: string;
    readonly muscleGroupIds: readonly number[];
}
export interface IProgramChanges {
    readonly name?: string | undefined;
    readonly objective?: string | undefined;
    readonly description?: string | undefined;
    readonly active?: boolean | undefined;
    // Si viene, reemplaza TODO el conjunto de grupos musculares del programa
    readonly muscleGroupIds?: readonly number[] | undefined;
}
export interface ITrainerPermissionsInput {
    readonly canGenerate: boolean;
    readonly canValidate: boolean;
}
export interface ITrainerCandidate {
    readonly isHeadTrainer: boolean;
    readonly active: boolean;
}
export interface IEnrollmentResult {
    readonly state: string;
    readonly registrationDate: Date;
}

// Operaciones de gestión (escritura y consultas auxiliares) sobre programas
export interface IProgramManagementGateway {
    findMuscleGroupsByProgram(programId: number): Promise<IMuscleGroup[]>;
    // Devuelve los ids que NO existen en el catálogo
    findMissingMuscleGroupIds(ids: readonly number[]): Promise<number[]>;
    programNameExists(name: string, excludeProgramId?: number): Promise<boolean>;
    createProgram(data: INewProgramData): Promise<number>;
    // false si el programa no existe
    updateProgram(programId: number, changes: IProgramChanges): Promise<boolean>;
    findTrainer(trainerId: number): Promise<ITrainerCandidate | null>;
    setTrainerPermissions(
        programId: number,
        trainerId: number,
        permissions: ITrainerPermissionsInput,
    ): Promise<void>;
    isActiveClient(clientId: number): Promise<boolean>;
    upsertEnrollment(
        programId: number,
        clientId: number,
        state: string,
    ): Promise<IEnrollmentResult>;
    // Acepta una solicitud de inscripción: verifica que exista, inscribe al cliente
    // y elimina la solicitud. Si no hay estado explícito, el tipo de solicitud
    // decide el estado final (DESASIGNAR -> Inactivo; ASIGNAR/REASIGNAR -> Activo).
    // Devuelve null si no había solicitud pendiente.
    acceptEnrollmentRequest(
        programId: number,
        clientId: number,
        state?: string | undefined,
    ): Promise<IEnrollmentResult | null>;
}
