import type {
    ITrainerFilters,
    ITrainerGateway,
    ITrainerPage,
    ITrainerProgramFilters,
} from "../../../application/gateways/trainers/trainer-gateway.js";
import type { ITrainerProgram, ITrainerSummary } from "../../../domain/entities/trainers/trainer-summary.js";
import type { MemberAccessScope } from "../../../domain/policies/shared/member-access-scope.js";
import type { ITrainerDataSource, ITrainerRecord } from "../../data-sources/trainers/trainer-data-source.js";

// Traduce el registro a entidad: calcula cuantos programas tiene y sus permisos en el programa filtrado
function toTrainerSummary(record: ITrainerRecord, programId: number | undefined): ITrainerSummary {
    const programs = new Set([...record.generateProgramIds, ...record.validateProgramIds]);
    return {
        trainerId: record.idTrainer,
        name: record.name,
        email: record.email,
        phone: record.phone,
        specialty: record.specialty,
        isHeadTrainer: record.isHeadTrainer,
        active: record.active,
        registerDate: record.registerDate,
        programsCount: programs.size,
        programPermissions:
            programId === undefined
                ? null
                : {
                      canGenerate: record.generateProgramIds.includes(programId),
                      canValidate: record.validateProgramIds.includes(programId),
                  },
    };
}

// Implementación del contrato de entrenadores sobre su fuente de datos
export class TrainerGatewayImpl implements ITrainerGateway {
    constructor(private readonly dataSource: ITrainerDataSource) {}
    async findManyByScope(scope: MemberAccessScope, filters: ITrainerFilters): Promise<ITrainerPage> {
        const { records, total } = await this.dataSource.findMany(scope, filters);
        return { items: records.map((r) => toTrainerSummary(r, filters.programId)), total };
    }
    exists(trainerId: number): Promise<boolean> {
        return this.dataSource.exists(trainerId);
    }
    async findPrograms(trainerId: number, filters: ITrainerProgramFilters): Promise<ITrainerProgram[]> {
        const records = await this.dataSource.findPrograms(trainerId, filters);
        return records.map((r) => ({
            programId: r.idProgram,
            name: r.name,
            objective: r.objective,
            active: r.active,
            permissions: { canGenerate: r.canGenerate, canValidate: r.canValidate },
        }));
    }
}
