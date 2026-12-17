import type { IRoutineGateway } from "../../gateways/routines/routine-gateway.js";
import type { IRoutineStructureGateway } from "../../gateways/routines/routine-structure-gateway.js";

export interface IRoutineConsistencyOptions {
    // Si es true, elimina de MongoDB las estructuras que ya no tienen rutina
    // en PostgreSQL. Con false solo se diagnostica.
    readonly deleteOrphans: boolean;
}

export interface IRoutineConsistencyReport {
    readonly routinesInPostgres: number;
    readonly structuresInMongo: number;
    // Documentos de MongoDB cuyo _id no corresponde a ninguna rutina.
    readonly orphanStructureIds: readonly number[];
    // Rutinas de PostgreSQL que no tienen estructura en MongoDB. No se reparan
    // automáticamente porque la estructura no puede reconstruirse desde el
    // modelo relacional; se informan para revisarlas.
    readonly missingStructureIds: readonly number[];
    // Estructuras realmente eliminadas en esta ejecución.
    readonly deletedStructureIds: readonly number[];
    readonly consistent: boolean;
}

// La rutina vive en PostgreSQL y su estructura variable en MongoDB. Este
// servicio compara ambas fuentes y elimina los documentos de MongoDB que
// quedaron huérfanos (por ejemplo, si una rutina se borró directamente en
// PostgreSQL o si una compensación no llegó a ejecutarse).
export class RoutineConsistencyService {
    constructor(
        private readonly routines: IRoutineGateway,
        private readonly structures: IRoutineStructureGateway,
    ) {}

    async run(
        { deleteOrphans }: IRoutineConsistencyOptions,
    ): Promise<IRoutineConsistencyReport> {
        // El orden importa: primero se toma la foto de MongoDB y después la de
        // PostgreSQL. Si entre ambas se crea una rutina con su estructura, el
        // documento nuevo no está en la primera foto y nunca se borra por error.
        const structureIds = await this.structures.listStructureRoutineIds();
        const routineIds = await this.routines.listRoutineIds();

        const routineIdSet = new Set(routineIds);
        const structureIdSet = new Set(structureIds);

        const orphanStructureIds = uniqueSorted(
            structureIds.filter((id) => !routineIdSet.has(id)),
        );
        const missingStructureIds = uniqueSorted(
            routineIds.filter((id) => !structureIdSet.has(id)),
        );

        let deletedStructureIds: readonly number[] = [];
        if (deleteOrphans && orphanStructureIds.length > 0) {
            await this.structures.deleteStructures(orphanStructureIds);
            deletedStructureIds = orphanStructureIds;
        }

        return {
            routinesInPostgres: routineIdSet.size,
            structuresInMongo: structureIdSet.size,
            orphanStructureIds,
            missingStructureIds,
            deletedStructureIds,
            consistent:
                (deleteOrphans || orphanStructureIds.length === 0) &&
                missingStructureIds.length === 0,
        };
    }
}

function uniqueSorted(ids: readonly number[]): number[] {
    return [...new Set(ids)].sort((left, right) => left - right);
}
