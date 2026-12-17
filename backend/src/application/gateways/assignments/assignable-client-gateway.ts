import type { IAssignableClient } from "../../../domain/entities/assignments/assignable-client.js";

// Devuelve null si el id no corresponde a un cliente
export interface IAssignableClientGateway {
    findById(clientId: number): Promise<IAssignableClient | null>;
}
