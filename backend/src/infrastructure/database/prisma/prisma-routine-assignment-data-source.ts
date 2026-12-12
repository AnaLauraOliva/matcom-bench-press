import { INITIAL_ASSIGNMENT_STATE } from "../../../domain/entities/assignment-state.js";
import type {
    AssignRoutineDataResult,
    IAssignRoutineDataOptions,
    IRoutineAssignmentDataSource,
    IRoutineAssignmentRecord,
} from "../../../interfaces/data-sources/routine-assignment-data-source.js";
import type { PrismaClient } from "./prisma-client.js";

// La clave primaria (idClient, idRoutine) de Rutina_Asignada es la que impide duplicados
// en la base de datos, aunque dos peticiones lleguen a la vez
export class PrismaRoutineAssignmentDataSource
    implements IRoutineAssignmentDataSource
{
    constructor(private readonly prisma: PrismaClient) {}

    async exists(idRoutine: number, idClient: number): Promise<boolean> {
        const row = await this.prisma.assignedRoutine.findUnique({
            where: { idClient_idRoutine: { idClient, idRoutine } },
            select: { idClient: true },
        });
        return row !== null;
    }

    async insert(idRoutine: number, idClient: number): Promise<boolean> {
        try {
            await this.prisma.assignedRoutine.create({
                data: {
                    idClient,
                    idRoutine,
                    state: INITIAL_ASSIGNMENT_STATE,
                },
            });
            return true;
        } catch (error) {
            if (isUniqueViolation(error)) return false;
            throw error;
        }
    }

    async assign(
        idRoutine: number,
        idClient: number,
        options: IAssignRoutineDataOptions = {},
    ): Promise<AssignRoutineDataResult> {
        try {
            return await this.prisma.$transaction(async (tx) => {
                if (options.requireRequest === true) {
                    const request = await tx.assignmentRequest.findUnique({
                        where: {
                            clientId_routineId: {
                                clientId: idClient,
                                routineId: idRoutine,
                            },
                        },
                        select: { idRequest: true },
                    });
                    if (request === null) return "request-not-found";
                }

                const existing = await tx.assignedRoutine.findUnique({
                    where: { idClient_idRoutine: { idClient, idRoutine } },
                    select: { idClient: true },
                });
                if (existing !== null) return "already-assigned";

                await tx.assignedRoutine.create({
                    data: {
                        idClient,
                        idRoutine,
                        state: INITIAL_ASSIGNMENT_STATE,
                    },
                });

                // La solicitud pendiente, si existe, queda consumida por la asignación.
                await tx.assignmentRequest.deleteMany({
                    where: { clientId: idClient, routineId: idRoutine },
                });

                return "assigned";
            });
        } catch (error) {
            // Carrera entre dos peticiones: la clave única decide.
            if (isUniqueViolation(error)) return "already-assigned";
            throw error;
        }
    }

    async findOne(
        idRoutine: number,
        idClient: number,
    ): Promise<IRoutineAssignmentRecord | null> {
        return this.prisma.assignedRoutine.findUnique({
            where: { idClient_idRoutine: { idClient, idRoutine } },
            select: { idRoutine: true, idClient: true, state: true },
        });
    }

    async findByClient(
        idClient: number,
        state?: string,
    ): Promise<readonly IRoutineAssignmentRecord[]> {
        return this.prisma.assignedRoutine.findMany({
            where: { idClient, ...(state === undefined ? {} : { state }) },
            select: { idRoutine: true, idClient: true, state: true },
            orderBy: { idRoutine: "asc" },
        });
    }

    async updateState(
        idRoutine: number,
        idClient: number,
        state: string,
    ): Promise<boolean> {
        // updateMany no lanza si la fila no existe: devuelve count = 0.
        const result = await this.prisma.assignedRoutine.updateMany({
            where: { idClient, idRoutine },
            data: { state },
        });
        return result.count > 0;
    }
}

function isUniqueViolation(error: unknown): boolean {
    return (
        typeof error === "object" &&
        error !== null &&
        (error as { code?: unknown }).code === "P2002"
    );
}
