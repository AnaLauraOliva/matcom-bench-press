import {
    IEnrollmentResult,
    INewProgramData,
    IProgramChanges,
    IProgramManagementGateway,
    ITrainerCandidate,
    ITrainerPermissionsInput,
} from "../../../application/gateways/programs/program-management-gateway.js";
import { IMuscleGroup } from "../../../domain/entities/programs/program-detail.js";
import {
    IMuscleGroupRecord,
    IProgramManagementDataSource,
} from "../../data-sources/programs/program-management-data-source.js";

const toMuscleGroup = (r: IMuscleGroupRecord): IMuscleGroup => ({ groupId: r.idGroup, name: r.name });

// Adapta el data source de gestión de programas a las entidades de dominio
export class ProgramManagementGatewayImpl implements IProgramManagementGateway {
    constructor(private readonly dataSource: IProgramManagementDataSource) {}

    async findMuscleGroupsByProgram(programId: number): Promise<IMuscleGroup[]> {
        return (await this.dataSource.findMuscleGroupsByProgram(programId)).map(toMuscleGroup);
    }
    findMissingMuscleGroupIds(ids: readonly number[]): Promise<number[]> {
        return this.dataSource.findMissingMuscleGroupIds(ids);
    }
    programNameExists(name: string, excludeProgramId?: number): Promise<boolean> {
        return this.dataSource.programNameExists(name, excludeProgramId);
    }
    createProgram(data: INewProgramData): Promise<number> {
        return this.dataSource.createProgram(data);
    }
    updateProgram(programId: number, changes: IProgramChanges): Promise<boolean> {
        return this.dataSource.updateProgram(programId, changes);
    }
    findTrainer(trainerId: number): Promise<ITrainerCandidate | null> {
        return this.dataSource.findTrainer(trainerId);
    }
    setTrainerPermissions(programId: number, trainerId: number, permissions: ITrainerPermissionsInput): Promise<void> {
        return this.dataSource.setTrainerPermissions(programId, trainerId, permissions);
    }
    isActiveClient(clientId: number): Promise<boolean> {
        return this.dataSource.isActiveClient(clientId);
    }
    async upsertEnrollment(programId: number, clientId: number, state: string): Promise<IEnrollmentResult> {
        return this.dataSource.upsertEnrollment(programId, clientId, state);
    }
    async acceptEnrollmentRequest(
        programId: number,
        clientId: number,
        state?: string | undefined,
    ): Promise<IEnrollmentResult> {
        return this.dataSource.acceptEnrollmentRequest(programId, clientId, state);
    }
}
