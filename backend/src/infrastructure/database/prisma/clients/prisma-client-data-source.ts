import type {
    IClientEnrollmentSort,
    IClientFilters,
} from "../../../../application/gateways/clients/client-gateway.js";
import type { EnrollmentState } from "../../../../domain/entities/enrollments/enrollment-state.js";
import type { MemberAccessScope } from "../../../../domain/policies/shared/member-access-scope.js";
import type {
    IClientDataSource,
    IClientProgramEnrollmentRecord,
    IClientRecord,
} from "../../../../interfaces/data-sources/clients/client-data-source.js";
import type { Prisma, PrismaClient } from "../../generated/client.js";
import { accessiblePrograms } from "../shared/prisma-member-filters.js";

const enrollmentSelect = {
    idProgram: true,
    state: true,
    registrationDate: true,
    program: { select: { name: true, objective: true, active: true } },
} satisfies Prisma.ProgramEnrollmentSelect;

type EnrollmentRow = Prisma.ProgramEnrollmentGetPayload<{ select: typeof enrollmentSelect }>;

function enrollmentOrderBy(
    order?: IClientEnrollmentSort,
): Prisma.ProgramEnrollmentOrderByWithRelationInput[] {
    const dir = order?.sortOrder ?? "asc";
    switch (order?.sortBy) {
        case "programId":
            return [{ idProgram: dir }];
        case "programObjective":
            return [{ program: { objective: dir } }, { idProgram: "asc" }];
        case "programActive":
            return [{ program: { active: dir } }, { idProgram: "asc" }];
        case "state":
            return [{ state: dir }, { idProgram: "asc" }];
        case "registrationDate":
            return [{ registrationDate: dir }, { idProgram: "asc" }];
        case "programName":
        case undefined:
            return [{ program: { name: dir } }, { idProgram: "asc" }];
    }
}

function toEnrollmentRecord(r: EnrollmentRow): IClientProgramEnrollmentRecord {
    return {
        idProgram: r.idProgram,
        state: r.state,
        registrationDate: r.registrationDate,
        programName: r.program.name,
        programObjective: r.program.objective,
        programActive: r.program.active,
    };
}

// Restricción de inscripciones según el alcance: un entrenador solo ve las de sus programas
function enrollmentScope(scope: MemberAccessScope): Prisma.ProgramEnrollmentWhereInput {
    return scope.kind === "programs" ? { program: accessiblePrograms(scope) } : {};
}

function clientWhere(scope: MemberAccessScope, f: IClientFilters): Prisma.ClientWhereInput {
    // Las cuentas eliminadas (nombre anonimizado a null) nunca se listan
    const and: Prisma.ClientWhereInput[] = [{ user: { name: { not: null } } }];
    if (f.search !== undefined) {
        and.push({ user: { name: { contains: f.search, mode: "insensitive" } } });
    }
    if (f.locationId !== undefined) and.push({ idLocation: f.locationId });
    if (f.gender !== undefined) and.push({ gender: f.gender });
    if (f.minAge !== undefined) and.push({ age: { gte: f.minAge } });
    if (f.maxAge !== undefined) and.push({ age: { lte: f.maxAge } });
    if (f.active !== undefined) and.push({ user: { active: f.active } });

    // Programa y estado se evalúan sobre la MISMA inscripción, y dentro de los programas visibles
    const enrollment: Prisma.ProgramEnrollmentWhereInput = { ...enrollmentScope(scope) };
    if (f.programId !== undefined) enrollment.idProgram = f.programId;
    if (f.enrollmentState !== undefined) enrollment.state = f.enrollmentState;
    if (Object.keys(enrollment).length > 0) and.push({ programEnrollments: { some: enrollment } });
    return { AND: and };
}

function clientOrderBy(f: IClientFilters): Prisma.ClientOrderByWithRelationInput[] {
    const dir = f.sortOrder ?? "asc";
    switch (f.sortBy) {
        case "age":
            return [{ age: dir }, { idClient: "asc" }];
        case "registerDate":
            return [{ user: { registerDate: dir } }, { idClient: "asc" }];
        default:
            return [{ user: { name: dir } }, { idClient: "asc" }];
    }
}

// Consultas Prisma sobre clientes y sus inscripciones a programas
export class PrismaClientDataSource implements IClientDataSource {
    constructor(private readonly prisma: PrismaClient) {}

    async findMany(
        scope: MemberAccessScope,
        filters: IClientFilters,
    ): Promise<{ records: IClientRecord[]; total: number }> {
        if (scope.kind === "none") return { records: [], total: 0 };
        const where = clientWhere(scope, filters);
        const [total, rows] = await this.prisma.$transaction([
            this.prisma.client.count({ where }),
            this.prisma.client.findMany({
                where,
                select: {
                    idClient: true,
                    age: true,
                    gender: true,
                    idLocation: true,
                    location: { select: { name: true } },
                    user: { select: { name: true, email: true, phone: true, active: true, registerDate: true } },
                    programEnrollments: {
                        where: enrollmentScope(scope),
                        select: { idProgram: true, state: true, registrationDate: true },
                    },
                },
                orderBy: clientOrderBy(filters),
                skip: (filters.page - 1) * filters.limit,
                take: filters.limit,
            }),
        ]);
        const records = rows.map((r) => ({
            idClient: r.idClient,
            name: r.user.name ?? "",
            email: r.user.email,
            phone: r.user.phone,
            age: r.age,
            gender: r.gender,
            idLocation: r.idLocation,
            locationName: r.location.name,
            active: r.user.active,
            registerDate: r.user.registerDate,
            enrollments: r.programEnrollments,
        }));
        return { records, total };
    }

    async exists(idClient: number): Promise<boolean> {
        const row = await this.prisma.client.findFirst({
            where: { idClient, user: { name: { not: null } } },
            select: { idClient: true },
        });
        return row !== null;
    }

    async findEnrollments(
        idClient: number,
        scope: MemberAccessScope,
        state?: EnrollmentState,
        order?: IClientEnrollmentSort,
    ): Promise<IClientProgramEnrollmentRecord[]> {
        if (scope.kind === "none") return [];
        const rows = await this.prisma.programEnrollment.findMany({
            where: { idClient, ...enrollmentScope(scope), ...(state !== undefined && { state }) },
            select: enrollmentSelect,
            orderBy: enrollmentOrderBy(order),
        });
        return rows.map(toEnrollmentRecord);
    }

    async findEnrollment(idClient: number, idProgram: number): Promise<IClientProgramEnrollmentRecord | null> {
        const row = await this.prisma.programEnrollment.findUnique({
            where: { idClient_idProgram: { idClient, idProgram } },
            select: enrollmentSelect,
        });
        return row ? toEnrollmentRecord(row) : null;
    }

    async updateEnrollmentState(
        idClient: number,
        idProgram: number,
        state: EnrollmentState,
    ): Promise<IClientProgramEnrollmentRecord> {
        const row = await this.prisma.programEnrollment.update({
            where: { idClient_idProgram: { idClient, idProgram } },
            data: { state },
            select: enrollmentSelect,
        });
        return toEnrollmentRecord(row);
    }
}
