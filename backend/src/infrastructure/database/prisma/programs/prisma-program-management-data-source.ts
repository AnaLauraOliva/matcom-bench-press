import {
    INewProgramData,
    IProgramChanges,
    ITrainerPermissionsInput,
} from "../../../../application/gateways/programs/program-management-gateway.js";
import {
    IEnrollmentRecord,
    IMuscleGroupRecord,
    IProgramClientRecord,
    IProgramManagementDataSource,
    IProgramTrainerRecord,
    ITrainerLookupRecord,
} from "../../../../interfaces/data-sources/programs/program-management-data-source.js";
import { Prisma, PrismaClient } from "../../generated/client.js";

export class PrismaProgramManagementDataSource implements IProgramManagementDataSource {
    constructor(private readonly prisma: PrismaClient) {}

    async findMuscleGroupsByProgram(idProgram: number): Promise<IMuscleGroupRecord[]> {
        const rows = await this.prisma.programCoversGroup.findMany({
            where: { idProgram },
            select: { group: { select: { idGroup: true, name: true } } },
            orderBy: { group: { name: "asc" } },
        });
        return rows.map((r) => r.group);
    }

    async findMissingMuscleGroupIds(ids: readonly number[]): Promise<number[]> {
        const found = await this.prisma.muscleGroup.findMany({
            where: { idGroup: { in: [...ids] } },
            select: { idGroup: true },
        });
        const existing = new Set(found.map((g) => g.idGroup));
        return ids.filter((id) => !existing.has(id));
    }

    async programNameExists(name: string, excludeIdProgram?: number): Promise<boolean> {
        const row = await this.prisma.trainingProgram.findFirst({
            where: {
                name: { equals: name, mode: "insensitive" },
                ...(excludeIdProgram !== undefined && { idProgram: { not: excludeIdProgram } }),
            },
            select: { idProgram: true },
        });
        return row !== null;
    }

    async createProgram(data: INewProgramData): Promise<number> {
        const row = await this.prisma.trainingProgram.create({
            data: {
                name: data.name,
                objective: data.objective,
                description: data.description,
                programCoversGroups: {
                    createMany: { data: data.muscleGroupIds.map((idGroup) => ({ idGroup })) },
                },
            },
            select: { idProgram: true },
        });
        return row.idProgram;
    }

    async updateProgram(idProgram: number, changes: IProgramChanges): Promise<boolean> {
        return this.prisma.$transaction(async (tx) => {
            const exists = await tx.trainingProgram.findUnique({
                where: { idProgram },
                select: { idProgram: true, active: true },
            });
            if (!exists) return false;

            const data: Prisma.TrainingProgramUpdateInput = {};
            if (changes.name !== undefined) data.name = changes.name;
            if (changes.objective !== undefined) data.objective = changes.objective;
            if (changes.description !== undefined) data.description = changes.description;
            if (changes.active !== undefined) data.active = changes.active;
            if (Object.keys(data).length > 0) {
                await tx.trainingProgram.update({ where: { idProgram }, data });
            }

            // Al desactivar un programa, sus solicitudes pendientes de inscripción
            // dejan de ser válidas y se eliminan.
            if (changes.active === false) {
                await tx.enrollmentRequest.deleteMany({
                    where: { trainingProgramId: idProgram },
                });
            }

            // Al desactivar un programa, las rutinas asignadas que solo
            // compartían ese programa activo con el cliente se quedan sin
            // ningún programa activo compartido: se desasignan (estado
            // Inactivo), igual que exige la regla de asignación. Solo se hace
            // en la transición activo → inactivo, no si ya estaba inactivo.
            if (changes.active === false && exists.active) {
                const assignmentsToDeactivate = await tx.assignedRoutine.findMany({
                    where: {
                        state: "Activo",
                        client: {
                            programEnrollments: {
                                some: { idProgram, state: "Activo" },
                            },
                        },
                        routine: {
                            routineBelongProgram: { some: { idProgram } },
                        },
                    },
                    select: { idClient: true, idRoutine: true },
                });

                for (const assignment of assignmentsToDeactivate) {
                    // ¿Queda otro programa activo del que la rutina forme
                    // parte y en el que el cliente siga inscrito como Activo?
                    const otherActiveShared = await tx.routineBelongProgram.count({
                        where: {
                            idRoutine: assignment.idRoutine,
                            idProgram: { not: idProgram },
                            trainingProgram: {
                                active: true,
                                programEnrollments: {
                                    some: {
                                        idClient: assignment.idClient,
                                        state: "Activo",
                                    },
                                },
                            },
                        },
                    });
                    if (otherActiveShared === 0) {
                        await tx.assignedRoutine.update({
                            where: {
                                idClient_idRoutine: {
                                    idClient: assignment.idClient,
                                    idRoutine: assignment.idRoutine,
                                },
                            },
                            data: { state: "Inactivo" },
                        });
                    }
                }
            }

            if (changes.muscleGroupIds !== undefined) {
                await tx.programCoversGroup.deleteMany({ where: { idProgram } });
                await tx.programCoversGroup.createMany({
                    data: changes.muscleGroupIds.map((idGroup) => ({ idProgram, idGroup })),
                });
            }
            return true;
        });
    }

    async findTrainer(idTrainer: number): Promise<ITrainerLookupRecord | null> {
        const row = await this.prisma.trainer.findUnique({
            where: { idTrainer },
            select: {
                user: { select: { active: true } },
                headTrainer: { select: { idHeadTrainer: true } },
            },
        });
        return row
            ? { isHeadTrainer: row.headTrainer !== null, active: row.user.active }
            : null;
    }

    async setTrainerPermissions(
        idProgram: number,
        idTrainer: number,
        { canGenerate, canValidate }: ITrainerPermissionsInput,
    ): Promise<void> {
        await this.prisma.$transaction(async (tx) => {
            if (canGenerate) {
                await tx.generateRoutinePermission.upsert({
                    where: { idTrainer_idProgram: { idTrainer, idProgram } },
                    create: { idTrainer, idProgram },
                    update: {},
                });
            } else {
                await tx.generateRoutinePermission.deleteMany({ where: { idTrainer, idProgram } });
            }
            // En BD el permiso de validar referencia a Jefe_de_sala (mismo id que el entrenador)
            if (canValidate) {
                await tx.validateRoutinePermission.upsert({
                    where: { idTrainer_idProgram: { idTrainer: idTrainer, idProgram } },
                    create: { idTrainer: idTrainer, idProgram },
                    update: {},
                });
            } else {
                await tx.validateRoutinePermission.deleteMany({
                    where: { idHeadTrainer: idTrainer, idProgram },
                });
            }
        });
    }

    async isActiveClient(idClient: number): Promise<boolean> {
        const row = await this.prisma.client.findUnique({
            where: { idClient },
            select: { user: { select: { active: true } } },
        });
        return row?.user.active === true;
    }

    async upsertEnrollment(idProgram: number, idClient: number, state: string): Promise<IEnrollmentRecord> {
        // En la actualización se conserva la fecha de inscripción original
        return this.prisma.programEnrollment.upsert({
            where: { idClient_idProgram: { idClient, idProgram } },
            create: { idClient, idProgram, state },
            update: { state },
            select: { state: true, registrationDate: true },
        });
    }

    async acceptEnrollmentRequest(
        idProgram: number,
        idClient: number,
        state?: string,
    ): Promise<IEnrollmentRecord> {
        return this.prisma.$transaction(async (tx) => {
            const request = await tx.enrollmentRequest.findUnique({
                where: {
                    clientId_trainingProgramId: {
                        clientId: idClient,
                        trainingProgramId: idProgram,
                    },
                },
                select: { idRequest: true, type: true },
            });

            // La solicitud es opcional. Si existe, su tipo define el estado
            // final; sin solicitud se inscribe como Activo por defecto.
            const finalState =
                state ??
                (request?.type === "DESASIGNAR" ? "Inactivo" : "Activo");

            // Se reutiliza la misma lógica de inscripción que el resto del flujo.
            const enrollment = await tx.programEnrollment.upsert({
                where: { idClient_idProgram: { idClient, idProgram } },
                create: { idClient, idProgram, state: finalState },
                update: { state: finalState },
                select: { state: true, registrationDate: true },
            });
            if (request !== null) {
                await tx.enrollmentRequest.delete({
                    where: { idRequest: request.idRequest },
                });
            }
            return enrollment;
        });
    }
}
