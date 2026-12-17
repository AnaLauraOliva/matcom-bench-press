import { GetAdjustmentPerformanceInteractor } from "../../application/use-cases/reports/get-adjustment-performance/get-adjustment-performance-interactor.js";
import { AdjustmentPerformancePolicy } from "../../domain/policies/reports/adjustment-performance-policy.js";
import { SessionPolicy } from "../../domain/policies/sessions/session-policy.js";
import { AdjustmentPerformanceAnalyzer } from "../../domain/services/reports/adjustment-performance-analyzer.js";
import { PrismaAdjustmentPerformanceDataSource } from "../../infrastructure/database/prisma/reports/prisma-adjustment-performance-data-source.js";
import type { PrismaClient } from "../../infrastructure/database/prisma/prisma-client.js";
import { GetAdjustmentPerformanceController } from "../../interfaces/controllers/reports/get-adjustment-performance-controller.js";
import { AdjustmentPerformanceGatewayImpl } from "../../interfaces/gateways/reports/adjustment-performance-gateway-impl.js";
import type { SessionResolver } from "../../interfaces/http/session-resolver.js";

export interface AdjustmentPerformanceModuleDependencies {
    readonly prisma: PrismaClient;
    readonly sessions: SessionResolver;
}

// Cableado de la comparación de clientes con ajustes frente a su sede
export function createAdjustmentPerformanceControllers({
    prisma,
    sessions,
}: AdjustmentPerformanceModuleDependencies) {
    const getAdjustmentPerformance = new GetAdjustmentPerformanceInteractor(
        new AdjustmentPerformanceGatewayImpl(new PrismaAdjustmentPerformanceDataSource(prisma)),
        new AdjustmentPerformancePolicy(),
        new SessionPolicy(),
        new AdjustmentPerformanceAnalyzer(),
    );

    return {
        getAdjustmentPerformance: new GetAdjustmentPerformanceController(
            sessions,
            getAdjustmentPerformance,
        ),
    };
}
