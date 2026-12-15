// Opción mínima (id y nombre) para los listados no ordenables que alimentan
// los formularios de solicitudes de los clientes.
export interface IRequestOption {
    readonly id: number;
    readonly name: string;
}

export interface IRequestOptionResponse {
    readonly id: number;
    readonly name: string;
}

export function toRequestOptionResponse(
    option: IRequestOption,
): IRequestOptionResponse {
    return { id: option.id, name: option.name };
}
