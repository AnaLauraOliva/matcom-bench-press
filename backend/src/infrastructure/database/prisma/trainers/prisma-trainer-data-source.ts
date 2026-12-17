import type { ITrainerFilters, ITrainerProgramFilters } from "../../../../application/gateways/trainers/trainer-gateway.js";
import type { MemberAccessScope } from "../../../../domain/policies/shared/member-access-scope.js";
import type {
    ITrainerDataSource,
    ITrainerProgramRecord,
    ITrainerRecord,
} from "../../../../interfaces/data-sources/trainers/trainer-data-source.js";
import type { Prisma, PrismaClient } from "../../generated/client.js";
import { accessiblePrograms } from "../shared/prisma-member-filters.js";

const trainerSelect = {
    idTrainer: true,
    specialty: true,
    user: { select: { name: true, email: true, phone: true, active: true, registerDate: true } },
    generateRoutinePermission: { select: { idProgram: true } },
    validateRoutinePermission: { select: { idProgram: true } },
    // Solo interesa saber si existe (es jefe de sala)
    headTrainer: true,
} satisfies Prisma.TrainerSelect;

function trainerWhere(scope: MemberAccessScope, f: ITrainerFilters): Prisma.TrainerWhereInput {
    // Las cuentas eliminadas (nombre anonimizado a null) nunca se listan
    const and: Prisma.TrainerWhereInput[] = [{ user: { name: { not: null } } }];
    if (f.search !== undefined) {
        and.push({ user: { name: { contains: f.search, mode: "insensitive" } } });
    }
    if (f.specialty !== undefined) {
        and.push({ specialty: { contains: f.specialty, mode: "insensitive" } });
    }
    if (f.active !== undefined) and.push({ user: { active: f.active } });
    if (f.isHeadTrainer !== undefined) {
        and.push(f.isHeadTrainer ? { headTrainer: { isNot: null } } : { headTrainer: { is: null } });
    }

    // Permisos: sobre el programa filtrado o, sin programId, sobre cualquier programa
    const programFilter = f.programId !== undefined ? { idProgram: f.programId } : {};
    const generates: Prisma.TrainerWhereInput = { generateRoutinePermission: { some: programFilter } };
    const validates: Prisma.TrainerWhereInput = {
        validateRoutinePermission: { some: programFilter },
    };
    const flags: Prisma.TrainerWhereInput[] = [];
    if (f.canGenerate !== undefined) flags.push(f.canGenerate ? generates : { NOT: generates });
    if (f.canValidate !== undefined) flags.push(f.canValidate ? validates : { NOT: validates });
    if (flags.length > 0) and.push(...flags);
    else if (f.programId !== undefined) and.push({ OR: [generates, validates] });

    // TRAINER / HEAD_TRAINER: solo ellos mismos y quienes comparten algún programa con ellos
    if (scope.kind === "programs") {
        const shared = accessiblePrograms(scope);
        and.push({
            OR: [
                { idTrainer: scope.idTrainer },
                { generateRoutinePermission: { some: { program: shared } } },
                { validateRoutinePermission: { some: { program: shared } } },
            ],
        });
    }
    return { AND: and };
}

function trainerOrderBy(f: ITrainerFilters): Prisma.TrainerOrderByWithRelationInput[] {
    const dir = f.sortOrder ?? "asc";
    switch (f.sortBy) {
        case "specialty":
            return [{ specialty: dir }, { idTrainer: "asc" }];
        case "registerDate":
            return [{ user: { registerDate: dir } }, { idTrainer: "asc" }];
        default:
            return [{ user: { name: dir } }, { idTrainer: "asc" }];
    }
}

/** Consultas Prisma sobre entrenadores y sus permisos por programa. */
export class PrismaTrainerDataSource implements ITrainerDataSource {
    constructor(private readonly prisma: PrismaClient) {}

    async findMany(
        scope: MemberAccessScope,
        filters: ITrainerFilters,
    ): Promise<{ records: ITrainerRecord[]; total: number }> {
        if (scope.kind === "none") return { records: [], total: 0 };
        const where = trainerWhere(scope, filters);
        const [total, rows] = await this.prisma.$transaction([
            this.prisma.trainer.count({ where }),
            this.prisma.trainer.findMany({
                where,
                select: trainerSelect,
                orderBy: trainerOrderBy(filters),
                skip: (filters.page - 1) * filters.limit,
                take: filters.limit,
            }),
        ]);
        const records = rows.map((r) => ({
            idTrainer: r.idTrainer,
            name: r.user.name ?? "",
            email: r.user.email,
            phone: r.user.phone,
            specialty: r.specialty,
            isHeadTrainer: r.headTrainer !== null,
            active: r.user.active,
            registerDate: r.user.registerDate,
            generateProgramIds: r.generateRoutinePermission.map((p) => p.idProgram),
            validateProgramIds: r.validateRoutinePermission.map((p) => p.idProgram),
        }));
        return { records, total };
    }

    async exists(idTrainer: number): Promise<boolean> {
        const row = await this.prisma.trainer.findFirst({
            where: { idTrainer, user: { name: { not: null } } },
            select: { idTrainer: true },
        });
        return row !== null;
    }

    async findPrograms(idTrainer: number, f: ITrainerProgramFilters): Promise<ITrainerProgramRecord[]> {
        const generates: Prisma.TrainingProgramWhereInput = {
            generateRoutinePermission: { some: { idTrainer } },
        };
        const validates: Prisma.TrainingProgramWhereInput = {
            validateRoutinePermission: { some: { idTrainer } },
        };
        const and: Prisma.TrainingProgramWhereInput[] = [{ OR: [generates, validates] }];
        if (f.canGenerate !== undefined) and.push(f.canGenerate ? generates : { NOT: generates });
        if (f.canValidate !== undefined) and.push(f.canValidate ? validates : { NOT: validates });

        const rows = await this.prisma.trainingProgram.findMany({
            where: { AND: and },
            select: {
                idProgram: true,
                name: true,
                objective: true,
                active: true,
                generateRoutinePermission: { where: { idTrainer }, select: { idTrainer: true } },
                validateRoutinePermission: { where: { idTrainer }, select: { idTrainer: true } },
            },
            orderBy: { name: "asc" },
        });
        const records = rows.map((r) => ({
            idProgram: r.idProgram,
            name: r.name,
            objective: r.objective,
            active: r.active,
            canGenerate: r.generateRoutinePermission.length > 0,
            canValidate: r.validateRoutinePermission.length > 0,
        }));

        const sortBy = f.sortBy ?? "name";
        const direction = f.sortOrder === "desc" ? -1 : 1;
        const value = (
            record: (typeof records)[number],
        ): string | number | boolean => {
            switch (sortBy) {
                case "programId":
                    return record.idProgram;
                case "objective":
                    return record.objective;
                case "active":
                    return record.active;
                case "canGenerate":
                    return record.canGenerate;
                case "canValidate":
                    return record.canValidate;
                case "name":
                    return record.name;
            }
        };
        records.sort((a, b) => {
            const aValue = value(a);
            const bValue = value(b);
            const comparison =
                typeof aValue === "number" && typeof bValue === "number"
                    ? aValue - bValue
                    : typeof aValue === "boolean" && typeof bValue === "boolean"
                      ? Number(aValue) - Number(bValue)
                      : String(aValue).localeCompare(String(bValue), "es", {
                            sensitivity: "base",
                        });
            return comparison * direction || a.idProgram - b.idProgram;
        });
        return records;
    }
}
