// Un cliente tal como lo necesita la asignación de rutinas:
// solo importa si existe y si su cuenta está activa.
export interface IAssignableClient {
    readonly id: number;
    readonly isActive: boolean;
}
