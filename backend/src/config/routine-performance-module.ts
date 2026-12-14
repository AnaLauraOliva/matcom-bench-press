import { GetRoutinePerformanceInteractor } from "../application/use-cases/get-routine-performance/get-routine-performance-interactor.js";
import { RoutineAccessPolicy } from "../domain/policies/routine-access-policy.js";
import { SessionPolicy } from "../domain/policies/session-policy.js";
import { RoutinePerformanceAnalyzer } from "../domain/services/routine-performance-analyzer.js";
import type { PrismaClient } from "../infrastructure/database/prisma/prisma-client.js";
import { PrismaRoutinePerformanceDataSource } from "../infrastructure/database/prisma/prisma-routine-performance-data-source.js";
import { GetRoutinePerformanceController } from "../interfaces/controllers/get-routine-performance-controller.js";
import { RoutinePerformanceGatewayImpl } from "../interfaces/gateways/routine-performance-gateway-impl.js";
import type { SessionResolver } from "../interfaces/http/session-resolver.js";

export interface RoutinePerformanceModuleDependencies {
    readonly prisma: PrismaClient;
    readonly sessions: SessionResolver;
}

/** Cableado del reporte de desempeño de clientes en rutinas por intensidad. */
export function createRoutinePerformanceControllers({
    prisma,
    sessions,
}: RoutinePerformanceModuleDependencies) {
    const getRoutinePerformance = new GetRoutinePerformanceInteractor(
        new RoutinePerformanceGatewayImpl(
            new PrismaRoutinePerformanceDataSource(prisma),
        ),
        new SessionPolicy(),
        new RoutineAccessPolicy(),
        new RoutinePerformanceAnalyzer(),
    );

    return {
        getRoutinePerformance: new GetRoutinePerformanceController(
            sessions,
            getRoutinePerformance,
        ),
    };
}
