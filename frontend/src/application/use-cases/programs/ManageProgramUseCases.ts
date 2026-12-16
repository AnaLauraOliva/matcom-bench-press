import type { ProgramEnrollmentRequest } from '../../../domain/entities/ClientProfile'
import type { MuscleGroup } from '../../../domain/entities/Exercise'
import type {
  AdminEnrollClientInput,
  CreateProgramInput,
  SetTrainerProgramPermissionsInput,
  TrainingProgramSummary,
  UpdateProgramInput,
} from '../../../domain/entities/TrainingProgram'
import type { ProgramRepository } from '../../ports/ProgramRepository'

/** Registra un nuevo programa de entrenamiento en el gimnasio. */
export class CreateProgram {
  private readonly repository: ProgramRepository

  constructor(repository: ProgramRepository) {
    this.repository = repository
  }

  execute(input: CreateProgramInput): Promise<TrainingProgramSummary> {
    const name = input.name.trim()
    const objective = input.objective.trim()
    const description = input.description.trim()

    if (!name) {
      return Promise.reject(new Error('El nombre del programa es obligatorio.'))
    }
    if (name.length > 100) {
      return Promise.reject(
        new Error('El nombre del programa no puede superar los 100 caracteres.'),
      )
    }
    if (!objective) {
      return Promise.reject(new Error('El objetivo del programa es obligatorio.'))
    }
    if (objective.length > 300) {
      return Promise.reject(
        new Error('El objetivo no puede superar los 300 caracteres.'),
      )
    }
    if (!description) {
      return Promise.reject(new Error('La descripción del programa es obligatoria.'))
    }
    if (!input.muscleGroupIds || input.muscleGroupIds.length === 0) {
      return Promise.reject(
        new Error('Debes seleccionar al menos un grupo muscular para el programa.'),
      )
    }

    return this.repository.createProgram({
      name,
      objective,
      description,
      muscleGroupIds: [...new Set(input.muscleGroupIds)],
    })
  }
}

/** Consulta los grupos musculares cubiertos por un programa. */
export class GetProgramMuscleGroups {
  private readonly repository: ProgramRepository

  constructor(repository: ProgramRepository) {
    this.repository = repository
  }

  execute(programId: number): Promise<MuscleGroup[]> {
    if (!Number.isInteger(programId) || programId <= 0) {
      return Promise.reject(new Error('Identificador de programa no válido.'))
    }

    return this.repository.getMuscleGroups(programId)
  }
}

/** Modifica un programa existente o actualiza su estado activo/inactivo. */
export class UpdateProgram {
  private readonly repository: ProgramRepository

  constructor(repository: ProgramRepository) {
    this.repository = repository
  }

  execute(
    programId: number,
    input: UpdateProgramInput,
  ): Promise<TrainingProgramSummary> {
    if (!Number.isInteger(programId) || programId <= 0) {
      return Promise.reject(new Error('Identificador de programa no válido.'))
    }

    const payload: UpdateProgramInput = {}
    if (input.name !== undefined) {
      const name = input.name.trim()
      if (!name) {
        return Promise.reject(
          new Error('El nombre del programa no puede estar vacío.'),
        )
      }
      if (name.length > 100) {
        return Promise.reject(
          new Error('El nombre del programa no puede superar los 100 caracteres.'),
        )
      }
      payload.name = name
    }

    if (input.objective !== undefined) {
      const objective = input.objective.trim()
      if (!objective) {
        return Promise.reject(
          new Error('El objetivo del programa no puede estar vacío.'),
        )
      }
      if (objective.length > 300) {
        return Promise.reject(
          new Error('El objetivo no puede superar los 300 caracteres.'),
        )
      }
      payload.objective = objective
    }

    if (input.description !== undefined) {
      const description = input.description.trim()
      if (!description) {
        return Promise.reject(
          new Error('La descripción del programa no puede estar vacía.'),
        )
      }
      payload.description = description
    }

    if (input.active !== undefined) {
      payload.active = Boolean(input.active)
    }

    if (input.muscleGroupIds !== undefined) {
      if (input.muscleGroupIds.length === 0) {
        return Promise.reject(
          new Error('El programa debe cubrir al menos un grupo muscular.'),
        )
      }
      payload.muscleGroupIds = [...new Set(input.muscleGroupIds)]
    }

    if (Object.keys(payload).length === 0) {
      return Promise.reject(
        new Error('Debes enviar al menos un campo para actualizar el programa.'),
      )
    }

    return this.repository.updateProgram(programId, payload)
  }
}

/** Asigna o revoca permisos de generar/validar a un entrenador en un programa. */
export class SetTrainerProgramPermissions {
  private readonly repository: ProgramRepository

  constructor(repository: ProgramRepository) {
    this.repository = repository
  }

  execute(input: SetTrainerProgramPermissionsInput): Promise<void> {
    if (!Number.isInteger(input.programId) || input.programId <= 0) {
      return Promise.reject(new Error('Identificador de programa no válido.'))
    }
    if (!Number.isInteger(input.trainerId) || input.trainerId <= 0) {
      return Promise.reject(new Error('Identificador de entrenador no válido.'))
    }

    return this.repository.setTrainerPermissions(input)
  }
}

/** Inscribe o actualiza el estado de inscripción de un cliente en un programa. */
export class AdminEnrollClient {
  private readonly repository: ProgramRepository

  constructor(repository: ProgramRepository) {
    this.repository = repository
  }

  execute(input: AdminEnrollClientInput): Promise<void> {
    if (!Number.isInteger(input.programId) || input.programId <= 0) {
      return Promise.reject(new Error('Identificador de programa no válido.'))
    }
    if (!Number.isInteger(input.clientId) || input.clientId <= 0) {
      return Promise.reject(new Error('Identificador de cliente no válido.'))
    }

    return this.repository.enrollClient(input)
  }
}

/** Consulta las solicitudes pendientes de inscripción en programas de todo el gimnasio. */
export class GetAdminEnrollmentRequests {
  private readonly repository: ProgramRepository

  constructor(repository: ProgramRepository) {
    this.repository = repository
  }

  execute(): Promise<ProgramEnrollmentRequest[]> {
    return this.repository.getEnrollmentRequests()
  }
}

/** Rechaza una solicitud de inscripción eliminándola del sistema. */
export class RejectAdminEnrollmentRequest {
  private readonly repository: ProgramRepository

  constructor(repository: ProgramRepository) {
    this.repository = repository
  }

  execute(requestId: number): Promise<void> {
    if (!Number.isInteger(requestId) || requestId <= 0) {
      return Promise.reject(new Error('Identificador de solicitud no válido.'))
    }

    return this.repository.rejectEnrollmentRequest(requestId)
  }
}