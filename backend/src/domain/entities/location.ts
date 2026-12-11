// ILocation representa una sede ya almacenada por lo que tiene id
export interface ILocation extends ILocationData{
    readonly idLocation: number;
}
// Sede con datos derivados, para listados administrativos.
export interface ILocationWithClients extends ILocation{
    readonly clientsCount: number;
}
// ILocationData representa una sede que se va a almacenar, por lo que no tiene id
export interface ILocationData{
    readonly name: string;
    readonly address: string;
}

// Cambios parciales al cambiar una sede
export type LocationChanges = Partial<ILocationData>;