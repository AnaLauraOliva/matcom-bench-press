import type { MemberAccessScope } from "../../../../domain/policies/shared/member-access-scope.js";
import type { Prisma } from "../../generated/client.js";

type ProgramsScope = Extract<MemberAccessScope, { kind: "programs" }>;

// Programas a los que el entrenador/jefe de sala tiene acceso
// (TRAINER: los que puede generar; HEAD_TRAINER: los que puede generar o validar)
export function accessiblePrograms(scope: ProgramsScope): Prisma.TrainingProgramWhereInput {
    const generation: Prisma.TrainingProgramWhereInput = {
        generateRoutinePermission: { some: { idTrainer: scope.idTrainer } },
    };
    if (!scope.includeValidation) return generation;
    return {
        OR: [
            generation,
            { validateRoutinePermission: { some: { idTrainer: scope.idTrainer } } },
        ],
    };
}
