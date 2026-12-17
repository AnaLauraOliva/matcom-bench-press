import type { ITrainerFilters, ITrainerProgramFilters } from "../../../application/gateways/trainers/trainer-gateway.js";
import type { MemberAccessScope } from "../../../domain/policies/shared/member-access-scope.js";

export interface ITrainerRecord {
    readonly idTrainer: number;
    readonly name: string;
    readonly email: string;
    readonly phone: string | null;
    readonly specialty: string;
    readonly isHeadTrainer: boolean;
    readonly active: boolean;
    readonly registerDate: Date;
    // Programas en los que puede generar / validar
    readonly generateProgramIds: number[];
    readonly validateProgramIds: number[];
}
export interface ITrainerProgramRecord {
    readonly idProgram: number;
    readonly name: string;
    readonly objective: string;
    readonly active: boolean;
    readonly canGenerate: boolean;
    readonly canValidate: boolean;
}
export interface ITrainerDataSource {
    findMany(scope: MemberAccessScope, filters: ITrainerFilters): Promise<{ records: ITrainerRecord[]; total: number }>;
    exists(idTrainer: number): Promise<boolean>;
    findPrograms(idTrainer: number, filters: ITrainerProgramFilters): Promise<ITrainerProgramRecord[]>;
}
