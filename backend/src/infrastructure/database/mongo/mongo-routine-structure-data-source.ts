import type { Connection, Model } from "mongoose";
import type {
    IRoutineStructureDataSource,
    IRoutineStructureRecord,
} from "../../../interfaces/data-sources/routines/routine-structure-data-source.js";
import type { IRoutineStructureDocument } from "./routine-structure-document.js";
import { createRoutineStructureModel } from "./routine-structure-schema.js";

export class MongoRoutineStructureDataSource
    implements IRoutineStructureDataSource
{
    private readonly model: Model<IRoutineStructureDocument>;

    constructor(connection: Connection) {
        // La conexión ya viene creada desde el contenedor; aquí solo se
        // registra el modelo una vez.
        this.model = createRoutineStructureModel(connection);
    }

    async findByRoutineId(
        routineId: number,
    ): Promise<IRoutineStructureRecord | null> {
        // .lean() evita hidratar el documento de Mongoose y acelera la lectura.
        const document = await this.model.findById(routineId).lean();
        if (document === null) return null;
        return document as IRoutineStructureRecord;
    }

    async save(record: IRoutineStructureRecord): Promise<void> {
        await this.model.replaceOne({ _id: record._id }, record, {
            upsert: true,
        });
    }

    async clearByRoutineId(routineId: number): Promise<void> {
        // Se conserva el documento y su versión para no romper referencias
        // históricas; solo se eliminan los bloques y ejercicios.
        await this.model.updateOne(
            { _id: routineId },
            { $set: { bloques: [] } },
        );
    }

    async deleteByRoutineId(routineId: number): Promise<void> {
        await this.model.deleteOne({ _id: routineId });
    }

    async findAllRoutineIds(): Promise<number[]> {
        const documents = await this.model
            .find({}, { _id: 1 })
            .lean<Array<{ _id: number }>>();
        return documents.map((document) => document._id);
    }

    async deleteByRoutineIds(
        routineIds: readonly number[],
    ): Promise<number> {
        if (routineIds.length === 0) return 0;
        const result = await this.model.deleteMany({
            _id: { $in: [...routineIds] },
        });
        return result.deletedCount;
    }
}
