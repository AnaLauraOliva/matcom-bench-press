/**
 * Diagnóstico y reparación de la consistencia entre las rutinas de PostgreSQL
 * y sus estructuras en MongoDB.
 *
 * Uso:
 *   npm run mongo:consistency        # solo informa (no borra nada)
 *   npm run mongo:consistency:fix    # elimina las estructuras huérfanas
 *
 * Código de salida:
 *   0  las bases quedaron consistentes
 *   1  quedaron inconsistencias (huérfanas sin reparar o rutinas sin estructura)
 */

import "dotenv/config";
import { RoutineConsistencyService } from "../src/application/services/routines/routine-consistency-service.js";
import { env } from "../src/config/env.js";
import { connectMongo } from "../src/infrastructure/database/mongo/connect-mongo.js";
import { MongoRoutineStructureDataSource } from "../src/infrastructure/database/mongo/mongo-routine-structure-data-source.js";
import { createPrismaClient } from "../src/infrastructure/database/prisma/prisma-client.js";
import { PrismaRoutineDataSource } from "../src/infrastructure/database/prisma/routines/prisma-routine-data-source.js";
import { RoutineGatewayImpl } from "../src/interfaces/gateways/routines/routine-gateway-impl.js";
import { RoutineStructureGatewayImpl } from "../src/interfaces/gateways/routines/routine-structure-gateway-impl.js";

const fix = process.argv.includes("--fix");
const prisma = createPrismaClient(env.DATABASE_URL);
const mongoConnection = await connectMongo(env.MONGODB_URI);

try {
    const consistency = new RoutineConsistencyService(
        new RoutineGatewayImpl(new PrismaRoutineDataSource(prisma)),
        new RoutineStructureGatewayImpl(
            new MongoRoutineStructureDataSource(mongoConnection),
        ),
    );

    const report = await consistency.run({ deleteOrphans: fix });

    console.log(`Rutinas en PostgreSQL: ${report.routinesInPostgres}`);
    console.log(`Estructuras en MongoDB: ${report.structuresInMongo}`);
    console.log(
        `Estructuras huérfanas: ${report.orphanStructureIds.length}` +
            (report.orphanStructureIds.length > 0
                ? ` [${report.orphanStructureIds.join(", ")}]`
                : ""),
    );
    console.log(
        `Rutinas sin estructura: ${report.missingStructureIds.length}` +
            (report.missingStructureIds.length > 0
                ? ` [${report.missingStructureIds.join(", ")}]`
                : ""),
    );

    if (fix) {
        console.log(
            `Estructuras eliminadas: ${report.deletedStructureIds.length}` +
                (report.deletedStructureIds.length > 0
                    ? ` [${report.deletedStructureIds.join(", ")}]`
                    : ""),
        );
    } else if (report.orphanStructureIds.length > 0) {
        console.log(
            "Ejecuta `npm run mongo:consistency:fix` para eliminar las estructuras huérfanas.",
        );
    }

    process.exitCode = report.consistent ? 0 : 1;
} finally {
    await prisma.$disconnect();
    await mongoConnection.close();
}
