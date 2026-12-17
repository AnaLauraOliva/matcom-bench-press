import type {
    IValidatedRoutinesPage,
    IValidatorRoutinesGateway,
} from "../../../application/gateways/validation/validator-routines-gateway.js";
import {
    type IValidatedRoutineEntry,
    type IValidatedRoutineFilters,
    type IValidatedRoutineRange,
    type IValidationDailyCount,
    type IValidatorInfo,
    isValidatedState,
} from "../../../domain/entities/validation/validated-routine.js";
import type {
    IValidatedRoutineRecord,
    IValidatorRoutinesDataSource,
} from "../../data-sources/validation/validator-routines-data-source.js";

export class ValidatorRoutinesGatewayImpl implements IValidatorRoutinesGateway {
    constructor(private readonly dataSource: IValidatorRoutinesDataSource) {}

    async findValidator(validatorId: number): Promise<IValidatorInfo | null> {
        const record = await this.dataSource.findValidator(validatorId);
        return record ? { id: record.idValidator, name: record.name } : null;
    }

    async findPage(
        validatorId: number,
        filters: IValidatedRoutineFilters,
    ): Promise<IValidatedRoutinesPage> {
        const { rows, total } = await this.dataSource.findPage(validatorId, {
            state: filters.state,
            dateFrom: filters.dateFrom,
            dateTo: filters.dateTo,
            sortBy: filters.sortBy,
            sortOrder: filters.sortOrder,
            skip: (filters.page - 1) * filters.limit,
            take: filters.limit,
        });
        return { entries: rows.map(toEntry), total };
    }

    async countByDayAndState(
        validatorId: number,
        range: IValidatedRoutineRange,
    ): Promise<readonly IValidationDailyCount[]> {
        const rows = await this.dataSource.countByDayAndState(validatorId, range);
        return rows.map((row) => ({
            date: row.date,
            state: assertValidatedState(row.state),
            count: row.count,
        }));
    }
}

// La consulta ya filtra por Aprobada/Rechazada: otro valor sería un dato corrupto
// (inesperado), así que se deja lanzar
function assertValidatedState(state: string) {
    if (!isValidatedState(state)) {
        throw new Error(`Estado de validación inesperado "${state}".`);
    }
    return state;
}

function toEntry(record: IValidatedRoutineRecord): IValidatedRoutineEntry {
    return {
        validationId: record.idValidation,
        routineId: record.idRoutine,
        routineName: record.routineName,
        programs: record.programs.map((program) => ({
            id: program.idProgram,
            name: program.name,
        })),
        state: assertValidatedState(record.state),
        date: record.date,
        observations: record.observations,
    };
}
