import {
    INewProgramData,
    IProgramChanges,
    ITrainerPermissionsInput,
} from "../../../application/gateways/programs/program-management-gateway.js";

export interface IMuscleGroupRecord {
    readonly idGroup: number;
    readonly name: string;
}
export interface IProgramTrainerRecord {
    readonly idTrainer: number;
    readonly name: string | null;
    readonly specialty: string;
    readonly isHeadTrainer: boolean;
    readonly canGenerate: boolean;
    readonly canValidate: boolean;
}
export interface IProgramClientRecord {
    readonly idClient: number;
    readonly name: string | null;
    readonly age: number;
    readonly locationName: string;
    readonly state: string;
    readonly registrationDate: Date;
}
export interface ITrainerLookupRecord {
    readonly isHeadTrainer: boolean;
    readonly active: boolean;
}
export interface IEnrollmentRecord {
    readonly state: string;
    readonly registrationDate: Date;
}

export interface IProgramManagementDataSource {
    findMuscleGroupsByProgram(idProgram: number): Promise<IMuscleGroupRecord[]>;
    findMissingMuscleGroupIds(ids: readonly number[]): Promise<number[]>;
    programNameExists(name: string, excludeIdProgram?: number): Promise<boolean>;
    createProgram(data: INewProgramData): Promise<number>;
    updateProgram(idProgram: number, changes: IProgramChanges): Promise<boolean>;
    findTrainer(idTrainer: number): Promise<ITrainerLookupRecord | null>;
    setTrainerPermissions(idProgram: number, idTrainer: number, permissions: ITrainerPermissionsInput): Promise<void>;
    isActiveClient(idClient: number): Promise<boolean>;
    upsertEnrollment(idProgram: number, idClient: number, state: string): Promise<IEnrollmentRecord>;
    acceptEnrollmentRequest(
        idProgram: number,
        idClient: number,
        state?: string | undefined,
    ): Promise<IEnrollmentRecord>;
}
