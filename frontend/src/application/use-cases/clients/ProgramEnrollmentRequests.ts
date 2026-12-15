import type { ProgramEnrollmentRequest } from '../../../domain/entities/ClientProfile'
import type {
  ClientCommandRepository,
  ClientQueryRepository,
} from '../../ports/ClientRepository'

/** Lista las solicitudes pendientes de inscripción en programas del cliente. */
export class GetEnrollmentRequests {
  private readonly repository: ClientQueryRepository

  constructor(repository: ClientQueryRepository) {
    this.repository = repository
  }

  execute(): Promise<ProgramEnrollmentRequest[]> {
    return this.repository.getEnrollmentRequests()
  }
}

/** Solicita inscribirse (`ASIGNAR`) o cambiar estado (`Activo` / `Inactivo`) en un programa. */
export class RequestProgramEnrollmentChange {
  private readonly repository: ClientCommandRepository

  constructor(repository: ClientCommandRepository) {
    this.repository = repository
  }

  execute(params: {
    clientId: number
    programId: number
    action: 'enroll' | 'reactivate' | 'drop'
  }): Promise<ProgramEnrollmentRequest> {
    if (!Number.isInteger(params.clientId) || params.clientId <= 0) {
      return Promise.reject(new Error('Identificador de cliente no válido.'))
    }
    if (!Number.isInteger(params.programId) || params.programId <= 0) {
      return Promise.reject(new Error('Identificador de programa no válido.'))
    }

    if (params.action === 'enroll') {
      return this.repository.requestProgramEnrollment(
        params.clientId,
        params.programId,
      )
    }

    return this.repository.requestProgramStateChange(
      params.clientId,
      params.programId,
      params.action === 'reactivate' ? 'Activo' : 'Inactivo',
    )
  }
}

/** Cancela una solicitud pendiente de inscripción a programa. */
export class CancelEnrollmentRequest {
  private readonly repository: ClientCommandRepository

  constructor(repository: ClientCommandRepository) {
    this.repository = repository
  }

  execute(requestId: number): Promise<void> {
    if (!Number.isInteger(requestId) || requestId <= 0) {
      return Promise.reject(new Error('Identificador de solicitud no válido.'))
    }
    return this.repository.cancelEnrollmentRequest(requestId)
  }
}