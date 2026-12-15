// Un cliente tal como lo entrega el almacenamiento
export interface IAssignableClientRecord {
    readonly idClient: number;
    readonly isActive: boolean;
}

export interface IAssignableClientDataSource {
    findById(idClient: number): Promise<IAssignableClientRecord | null>;
}
