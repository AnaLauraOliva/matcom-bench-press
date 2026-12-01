import type { ClientProfile } from '../../domain/entities/ClientProfile'

// contrato que define las operaciones de acceso a datos para el cliente
export interface ClientRepository {
 
// obtiene el perfil detallado de un cliente a partir de su identificador 
  getProfileById(idUser: number): Promise<ClientProfile>

// desactiva de forma logica la cuenta del cliente indicado
  deactivateAccount(idUser: number): Promise<void>
}