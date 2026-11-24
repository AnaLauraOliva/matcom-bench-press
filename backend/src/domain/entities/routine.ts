// Parte de la rutina relacionada con la tabla Rutina de prisma

// Parámetros de generación de una rutina
export interface IGenerationParameters{
    readonly strength: number;
    readonly cardio: number;
    readonly flexibility: number;
    readonly exercisesNumber: number;
}

// Esquema en la base de datos relacional
export interface IRoutine {
    readonly id: number;
    readonly name: string;
    readonly date: Date;
    readonly creatorId: number;
    readonly parameters: IGenerationParameters;
    readonly programsId: readonly number[];
}
