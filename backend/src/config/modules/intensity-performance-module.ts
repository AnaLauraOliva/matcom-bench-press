import { GetIntensityPerformanceInteractor } from "../../application/use-cases/reports/get-intensity-performance/get-intensity-performance-interactor.js";
import { IntensityPerformancePolicy } from "../../domain/policies/reports/intensity-performance-policy.js";
import { SessionPolicy } from "../../domain/policies/sessions/session-policy.js";
import { IntensityPerformanceAnalyzer } from "../../domain/services/reports/intensity-performance-analyzer.js";
import { PrismaIntensityPerformanceDataSource } from "../../infrastructure/database/prisma/reports/prisma-intensity-performance-data-source.js";
import type { PrismaClient } from "../../infrastructure/database/prisma/prisma-client.js";
import { GetIntensityPerformanceController } from "../../interfaces/controllers/reports/get-intensity-performance-controller.js";
import { IntensityPerformanceGatewayImpl } from "../../interfaces/gateways/reports/intensity-performance-gateway-impl.js";
import type { SessionResolver } from "../../interfaces/http/session-resolver.js";

export interface IntensityPerformanceModuleDependencies {
    readonly prisma: PrismaClient;
    readonly sessions: SessionResolver;
}

// Cableado del análisis de intensidad y desempeño
export function createIntensityPerformanceControllers({
    prisma,
    sessions,
}: IntensityPerformanceModuleDependencies) {
    const getIntensityPerformance = new GetIntensityPerformanceInteractor(
        new IntensityPerformanceGatewayImpl(new PrismaIntensityPerformanceDataSource(prisma)),
        new IntensityPerformancePolicy(),
        new SessionPolicy(),
        new IntensityPerformanceAnalyzer(),
    );

    return {
        getIntensityPerformance: new GetIntensityPerformanceController(
            sessions,
            getIntensityPerformance,
        ),
    };
}
