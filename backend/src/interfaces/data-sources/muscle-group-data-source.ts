export interface MuscleGroupRecord {
  readonly id: number;
  readonly name: string;
}

export interface MuscleGroupDataSource {
  findAll(): Promise<readonly MuscleGroupRecord[]>;
  findByIds(ids: readonly number[]): Promise<readonly MuscleGroupRecord[]>;
}
