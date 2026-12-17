import type { IRoutineStructureGateway } from "../../../application/gateways/routines/routine-structure-gateway.js";
import type { IRoutineStructureData } from "../../../domain/entities/routines/routine-structure.js";

interface ICacheEntry {
    readonly value: IRoutineStructureData | null;
    readonly expiresAt: number;
}

export class CachedRoutineStructureGateway
    implements IRoutineStructureGateway
{
    private readonly cache = new Map<number, ICacheEntry>();

    constructor(
        private readonly inner: IRoutineStructureGateway,
        private readonly ttlSeconds: number,
        private readonly maxEntries: number,
    ) {}

    async findStructureByRoutineId(
        routineId: number,
    ): Promise<IRoutineStructureData | null> {
        const now = Date.now();
        const cached = this.cache.get(routineId);

        if (cached !== undefined) {
            if (cached.expiresAt > now) {
                return cached.value;
            }
            this.cache.delete(routineId);
        }

        const value = await this.inner.findStructureByRoutineId(routineId);
        this.setCache(routineId, value, now);
        return value;
    }

    async saveStructure(
        routineId: number,
        structure: IRoutineStructureData,
    ): Promise<void> {
        await this.inner.saveStructure(routineId, structure);
        this.setCache(routineId, structure, Date.now());
    }

    async clearStructure(routineId: number): Promise<void> {
        await this.inner.clearStructure(routineId);
        this.cache.delete(routineId);
    }

    async deleteStructure(routineId: number): Promise<void> {
        await this.inner.deleteStructure(routineId);
        this.cache.delete(routineId);
    }

    listStructureRoutineIds(): Promise<readonly number[]> {
        return this.inner.listStructureRoutineIds();
    }

    async deleteStructures(routineIds: readonly number[]): Promise<number> {
        const deleted = await this.inner.deleteStructures(routineIds);
        for (const routineId of routineIds) {
            this.cache.delete(routineId);
        }
        return deleted;
    }

    private setCache(
        routineId: number,
        value: IRoutineStructureData | null,
        now: number,
    ): void {
        if (this.cache.size >= this.maxEntries && !this.cache.has(routineId)) {
            const oldestKey = this.cache.keys().next().value;
            if (oldestKey !== undefined) {
                this.cache.delete(oldestKey);
            }
        }

        this.cache.set(routineId, {
            value,
            expiresAt: now + this.ttlSeconds * 1000,
        });
    }
}
