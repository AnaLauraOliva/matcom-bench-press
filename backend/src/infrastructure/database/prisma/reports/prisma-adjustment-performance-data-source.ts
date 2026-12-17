import type { IAdjustmentPerformanceFilters } from "../../../../domain/entities/reports/adjustment-performance.js";
import type { SessionAccessScope } from "../../../../domain/policies/sessions/session-policy.js";
import type {
    IAdjustedClientRecord,
    IAdjustmentPerformanceDataSource,
    ILocationSessionRecord,
} from "../../../../interfaces/data-sources/reports/adjustment-performance-data-source.js";
import type { PrismaClient } from "../../generated/client.js";
import { accessiblePrograms } from "../shared/prisma-member-filters.js";

export class PrismaAdjustmentPerformanceDataSource implements IAdjustmentPerformanceDataSource {
    constructor(private readonly prisma: PrismaClient) {}

    async programExists(idProgram: number): Promise<boolean> {
        return (await this.prisma.trainingProgram.count({ where: { idProgram } })) > 0;
    }

    async findProgramIds(
        scope: SessionAccessScope,
        idProgram?: number,
    ): Promise<readonly number[]> {
        if (scope.kind === "client") return [];
        const rows = await this.prisma.trainingProgram.findMany({
            where: {
                ...(idProgram !== undefined ? { idProgram } : {}),
                ...(scope.kind === "programs" ? accessiblePrograms(scope) : {}),
            },
            select: { idProgram: true },
        });
        return rows.map((row) => row.idProgram);
    }

    async findAdjustedClients(
        idPrograms: readonly number[],
        { locationId, state }: IAdjustmentPerformanceFilters,
    ): Promise<readonly IAdjustedClientRecord[]> {
        if (idPrograms.length === 0) return [];
        const allowed = new Set(idPrograms);

        const requests = await this.prisma.adjustmentRequest.findMany({
            where: {
                ...(state !== undefined ? { state } : {}),
                ...(locationId !== undefined ? { client: { idLocation: locationId } } : {}),
                routine: {
                    routineBelongProgram: { some: { idProgram: { in: [...allowed] } } },
                },
            },
            select: {
                idClient: true,
                client: {
                    select: {
                        idLocation: true,
                        location: { select: { name: true } },
                        user: { select: { name: true } },
                        programEnrollments: {
                            select: { idProgram: true, program: { select: { name: true } } },
                        },
                    },
                },
                routine: {
                    select: { routineBelongProgram: { select: { idProgram: true } } },
                },
            },
        });

        // Una fila por cliente y programa, aunque haya pedido varios ajustes.
        const rows = new Map<string, IAdjustedClientRecord>();
        for (const { idClient, client, routine } of requests) {
            const routinePrograms = new Set(routine.routineBelongProgram.map((p) => p.idProgram));
            for (const { idProgram, program } of client.programEnrollments) {
                if (!allowed.has(idProgram) || !routinePrograms.has(idProgram)) continue;
                const key = `${idClient}-${idProgram}`;
                rows.set(key, {
                    idClient,
                    clientName: client.user.name ?? "Desconocido",
                    idLocation: client.idLocation,
                    locationName: client.location.name,
                    idProgram,
                    programName: program.name,
                    adjustmentRequests: (rows.get(key)?.adjustmentRequests ?? 0) + 1,
                });
            }
        }

        return [...rows.values()].sort(
            (a, b) =>
                a.locationName.localeCompare(b.locationName) ||
                a.programName.localeCompare(b.programName) ||
                a.clientName.localeCompare(b.clientName),
        );
    }

    async findSessions(
        idPrograms: readonly number[],
        idLocations: readonly number[],
        { dateFrom, dateTo }: IAdjustmentPerformanceFilters,
    ): Promise<readonly ILocationSessionRecord[]> {
        if (idPrograms.length === 0 || idLocations.length === 0) return [];
        const ids = [...idPrograms];

        const rows = await this.prisma.session.findMany({
            where: {
                date: {
                    ...(dateFrom !== undefined ? { gte: dateFrom } : {}),
                    ...(dateTo !== undefined ? { lte: dateTo } : {}),
                },
                assignedRoutine: {
                    routine: { routineBelongProgram: { some: { idProgram: { in: ids } } } },
                    client: {
                        idLocation: { in: [...idLocations] },
                        programEnrollments: { some: { idProgram: { in: ids } } },
                    },
                },
            },
            select: {
                idClient: true,
                completionRate: true,
                assignedRoutine: {
                    select: {
                        client: {
                            select: {
                                idLocation: true,
                                programEnrollments: { select: { idProgram: true } },
                            },
                        },
                        routine: {
                            select: { routineBelongProgram: { select: { idProgram: true } } },
                        },
                    },
                },
            },
        });

        // Una sesión cuenta en cada programa que incluye la rutina y que el cliente cursa.
        return rows.flatMap((row) => {
            const { client, routine } = row.assignedRoutine;
            const enrolled = new Set(client.programEnrollments.map((e) => e.idProgram));
            return routine.routineBelongProgram
                .filter(({ idProgram }) => enrolled.has(idProgram) && ids.includes(idProgram))
                .map(({ idProgram }) => ({
                    idClient: row.idClient,
                    idLocation: client.idLocation,
                    idProgram,
                    completionRate: Number(row.completionRate),
                }));
        });
    }
}
