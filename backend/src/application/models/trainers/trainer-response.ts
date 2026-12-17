import type {
    ITrainerProgram,
    ITrainerProgramPermission,
    ITrainerSummary,
} from "../../../domain/entities/trainers/trainer-summary.js";

export interface ITrainerSummaryResponse {
    readonly trainerId: number;
    readonly name: string;
    readonly email: string | null;
    readonly phone: string | null;
    readonly specialty: string;
    readonly isHeadTrainer: boolean;
    readonly active: boolean;
    readonly registerDate: Date;
    readonly programsCount: number;
    readonly programPermissions: ITrainerProgramPermission | null;
}
export interface ITrainerProgramResponse {
    readonly programId: number;
    readonly name: string;
    readonly objective: string;
    readonly active: boolean;
    readonly permissions: ITrainerProgramPermission;
}

// Los datos de contacto solo salen para quien tiene permiso de verlos
export function toTrainerSummaryResponse(
    trainer: ITrainerSummary,
    canSeeContact: boolean,
): ITrainerSummaryResponse {
    return {
        trainerId: trainer.trainerId,
        name: trainer.name,
        email: canSeeContact ? trainer.email : null,
        phone: canSeeContact ? trainer.phone : null,
        specialty: trainer.specialty,
        isHeadTrainer: trainer.isHeadTrainer,
        active: trainer.active,
        registerDate: trainer.registerDate,
        programsCount: trainer.programsCount,
        programPermissions: trainer.programPermissions
            ? {
                  canGenerate: trainer.programPermissions.canGenerate,
                  canValidate: trainer.programPermissions.canValidate,
              }
            : null,
    };
}
export function toTrainerProgramResponse(program: ITrainerProgram): ITrainerProgramResponse {
    return {
        programId: program.programId,
        name: program.name,
        objective: program.objective,
        active: program.active,
        permissions: {
            canGenerate: program.permissions.canGenerate,
            canValidate: program.permissions.canValidate,
        },
    };
}
