// Representación de la rutina de la bd relacional
export interface IGenerationParameters {
    readonly exercisesNumber: number;
    readonly strength: number;
    readonly cardio: number;
    readonly flexibility: number;
}

export interface IRoutineSummary {
    readonly id: number;
    readonly name: string;
    readonly date: Date;
    readonly idCreator: number;
    readonly creatorName: string;
    readonly parameters: IGenerationParameters;
    readonly programNames: string[];
    readonly assignedClientsCount: number;
}
