import type { IRoutineAssignmentDataSource } from "../../../interfaces/data-sources/routine-assignment-data-source.js";
import type { PrismaClient } from "./prisma-client.js";

// Estado con el que nace toda asignación 
const INITIAL_ASSIGNMENT_STATE = "Activo";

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
}

function isUniqueViolation(error: unknown): boolean {
    return (
        typeof error === "object" &&
        error !== null &&
        (error as { code?: unknown }).code === "P2002"
    );
}
