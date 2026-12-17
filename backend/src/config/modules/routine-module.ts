import { MuscleGroupChecker } from "../../application/services/exercises/muscle-group-checker.js";
import { RoutineAccessChecker } from "../../application/services/routines/routine-access-checker.js";
import { RoutineStructureNameResolver } from "../../application/services/routines/routine-structure-name-resolver.js";
import { ChangeAssignmentStateInteractor } from "../../application/use-cases/assignments/change-assignment-state/change-assignment-state-interactor.js";
import { ListClientRoutinesInteractor } from "../../application/use-cases/assignments/list-client-routines/list-client-routines-interactor.js";
import { CompareRoutinesInteractor } from "../../application/use-cases/routines/compare-routines/compare-routines-interactor.js";
import { AssignRoutineInteractor } from "../../application/use-cases/assignments/assign-routine/assign-routine-interactor.js";
import { AcceptRoutineInteractor } from "../../application/use-cases/validation/accept-routine/accept-routine-interactor.js";
import { CreateManualRoutineInteractor } from "../../application/use-cases/routines/create-manual-routine/create-manual-routine-interactor.js";
import { DeleteRoutineInteractor } from "../../application/use-cases/routines/delete-routine/delete-routine-interactor.js";
import { UpdateManualRoutineInteractor } from "../../application/use-cases/routines/update-manual-routine/update-manual-routine-interactor.js";
import { GenerateRoutineInteractor } from "../../application/use-cases/routines/generate-routine/generate-routine-interactor.js";
import { GetRoutineParametersInteractor } from "../../application/use-cases/routines/get-routine-parameters/get-routine-parameters-interactor.js";
import { GetRoutineValidationHistoryInteractor } from "../../application/use-cases/validation/get-routine-validation-history/get-routine-validation-history-interactor.js";
import { GetRoutineInteractor } from "../../application/use-cases/routines/get-routine/get-routine-interactor.js";
import { ListRoutinesInteractor } from "../../application/use-cases/routines/list-routines/list-routines-interactor.js";
import { ListValidatorRoutinesInteractor } from "../../application/use-cases/validation/list-validator-routines/list-validator-routines-interactor.js";
import { ListValidationRoutinesInteractor } from "../../application/use-cases/validation/list-validation-routines/list-validation-routines-interactor.js";
import { RejectRoutineInteractor } from "../../application/use-cases/validation/reject-routine/reject-routine-interactor.js";
import { RegenerateRoutineInteractor } from "../../application/use-cases/routines/regenerate-routine/regenerate-routine-interactor.js";
import { ManualRoutinePolicy } from "../../domain/policies/routines/manual-routine-policy.js";
import { RoutineAccessPolicy } from "../../domain/policies/routines/routine-access-policy.js";
import { ValidatorRoutinesPolicy } from "../../domain/policies/validation/validator-routines-policy.js";
import { ValidationAccessPolicy } from "../../domain/policies/validation/validation-access-policy.js";
import { RoutineComparisonPolicy } from "../../domain/policies/routines/routine-comparison-policy.js";
import { RoutineBalanceAnalyzer } from "../../domain/services/routines/routine-balance-analyzer.js";
import { RoutineAssignmentPolicy } from "../../domain/policies/assignments/routine-assignment-policy.js";
import { RoutineGenerationPolicy } from "../../domain/policies/routines/routine-generation-policy.js";
import { RoutineGenerator } from "../../domain/services/routines/routine-generator.js";
import type { IAssignableClientGateway } from "../../application/gateways/assignments/assignable-client-gateway.js";
import type { ExerciseGateway } from "../../application/gateways/exercises/exercise-gateway.js";
import type { MuscleGroupGateway } from "../../application/gateways/exercises/muscle-group-gateway.js";
import type { IRoutineAssignmentGateway } from "../../application/gateways/assignments/routine-assignment-gateway.js";
import type { IRoutineAssignmentRequestGateway } from "../../application/gateways/assignments/routine-assignment-request-gateway.js";
import type { IRoutineCompositionGateway } from "../../application/gateways/routines/routine-composition-gateway.js";
import type { IRoutineGateway } from "../../application/gateways/routines/routine-gateway.js";
import type { IValidatorRoutinesGateway } from "../../application/gateways/validation/validator-routines-gateway.js";
import type { IRoutineStructureGateway } from "../../application/gateways/routines/routine-structure-gateway.js";
import { AcceptRoutineController } from "../../interfaces/controllers/validation/accept-routine-controller.js";
import { ChangeAssignmentStateController } from "../../interfaces/controllers/assignments/change-assignment-state-controller.js";
import { ListClientRoutinesController } from "../../interfaces/controllers/assignments/list-client-routines-controller.js";
import { CompareRoutinesController } from "../../interfaces/controllers/routines/compare-routines-controller.js";
import { AssignRoutineController } from "../../interfaces/controllers/assignments/assign-routine-controller.js";
import { CreateManualRoutineController } from "../../interfaces/controllers/routines/create-manual-routine-controller.js";
import { DeleteRoutineController } from "../../interfaces/controllers/routines/delete-routine-controller.js";
import { UpdateManualRoutineController } from "../../interfaces/controllers/routines/update-manual-routine-controller.js";
import { GenerateRoutineController } from "../../interfaces/controllers/routines/generate-routine-controller.js";
import { GetRoutineParametersController } from "../../interfaces/controllers/routines/get-routine-parameters-controller.js";
import { GetRoutineValidationHistoryController } from "../../interfaces/controllers/validation/get-routine-validation-history-controller.js";
import { GetRoutineController } from "../../interfaces/controllers/routines/get-routine-controller.js";
import { ListRoutinesController } from "../../interfaces/controllers/routines/list-routines-controller.js";
import { ListValidatorRoutinesController } from "../../interfaces/controllers/validation/list-validator-routines-controller.js";
import { ListValidationRoutinesController } from "../../interfaces/controllers/validation/list-validation-routines-controller.js";
import { RejectRoutineController } from "../../interfaces/controllers/validation/reject-routine-controller.js";
import { RegenerateRoutineController } from "../../interfaces/controllers/routines/regenerate-routine-controller.js";
import type { SessionResolver } from "../../interfaces/http/session-resolver.js";

export interface RoutineModuleDependencies {
    readonly routines: IRoutineGateway;
    readonly routineStructures: IRoutineStructureGateway;
    readonly exercises: ExerciseGateway;
    readonly muscleGroups: MuscleGroupGateway;
    readonly routineAssignments: IRoutineAssignmentGateway; 
    readonly routineAssignmentRequests: IRoutineAssignmentRequestGateway;
    readonly assignableClients: IAssignableClientGateway; 
    readonly sessions: SessionResolver;
    readonly routineCompositions: IRoutineCompositionGateway;
    readonly validatorRoutines: IValidatorRoutinesGateway; 
}

// Cableado de rutinas (generación, listado, detalle, parámetros y asignación).
export function createRoutineControllers({
    routines,
    routineStructures,
    exercises,
    muscleGroups,
    routineAssignments,
    routineAssignmentRequests,
    assignableClients,
    routineCompositions,
    validatorRoutines,
    sessions,
}: RoutineModuleDependencies) {
    // Círculo 1: las reglas de negocio.
    const accessPolicy = new RoutineAccessPolicy();
    const validationPolicy = new ValidationAccessPolicy();
    const generationPolicy = new RoutineGenerationPolicy();
    const manualPolicy = new ManualRoutinePolicy();
    const generator = new RoutineGenerator();
    const assignmentPolicy = new RoutineAssignmentPolicy(); 

    // Círculo 2: los servicios compartidos y los casos de uso.
    const accessChecker = new RoutineAccessChecker(routines, accessPolicy);
    const nameResolver = new RoutineStructureNameResolver(exercises);
    const muscleGroupChecker = new MuscleGroupChecker(muscleGroups);
    const generateRoutine = new GenerateRoutineInteractor(
        routines,
        routineStructures,
        exercises,
        muscleGroupChecker,
        generationPolicy,
        generator,
    );
    const createManualRoutine = new CreateManualRoutineInteractor(
        routines,
        routineStructures,
        exercises,
        manualPolicy,
    );
    const updateManualRoutine = new UpdateManualRoutineInteractor(
        routines,
        routineStructures,
        exercises,
        manualPolicy,
    );
    const deleteRoutine = new DeleteRoutineInteractor(
        routines,
        routineStructures,
        accessPolicy,
    );
    const regenerateRoutine = new RegenerateRoutineInteractor(
        routines,
        routineStructures,
        exercises,
        muscleGroupChecker,
        generationPolicy,
        generator,
    );
    const listRoutines = new ListRoutinesInteractor(routines, accessPolicy);
    const listValidationRoutines = new ListValidationRoutinesInteractor(
        routines,
        validationPolicy,
    );
    const acceptRoutine = new AcceptRoutineInteractor(
        routines,
        routineStructures,
        validationPolicy,
    );
    const rejectRoutine = new RejectRoutineInteractor(
        routines,
        validationPolicy,
    );
    const getRoutine = new GetRoutineInteractor(
        accessChecker,
        routineStructures,
        nameResolver,
    );
    const getRoutineParameters = new GetRoutineParametersInteractor(accessChecker);
    const getRoutineValidationHistory =
        new GetRoutineValidationHistoryInteractor(routines);
    const assignRoutine = new AssignRoutineInteractor( 
        accessChecker,
        assignmentPolicy,
        assignableClients,
        routineAssignments,
        routineAssignmentRequests,
    );

    const changeAssignmentState = new ChangeAssignmentStateInteractor( 
        accessChecker,
        assignmentPolicy,
        assignableClients,
        routineAssignments,
        routineAssignmentRequests,
    );
    const listClientRoutines = new ListClientRoutinesInteractor( 
        accessChecker,
        assignmentPolicy,
        assignableClients,
        routineAssignments,
    );
     const compareRoutines = new CompareRoutinesInteractor(
        accessChecker,
        new RoutineComparisonPolicy(),
        routineCompositions,
        exercises,
        muscleGroups,
        new RoutineBalanceAnalyzer(),
    );

    const listValidatorRoutines = new ListValidatorRoutinesInteractor( 
        validatorRoutines,
        new ValidatorRoutinesPolicy(),
    );

    // Círculo 3: los controladores.
    return {
        generateRoutine: new GenerateRoutineController(sessions, generateRoutine),
        createManualRoutine: new CreateManualRoutineController(
            sessions,
            createManualRoutine,
        ),
        updateManualRoutine: new UpdateManualRoutineController(
            sessions,
            updateManualRoutine,
        ),
        deleteRoutine: new DeleteRoutineController(sessions, deleteRoutine),
        regenerateRoutine: new RegenerateRoutineController(
            sessions,
            regenerateRoutine,
        ),
        listRoutines: new ListRoutinesController(sessions, listRoutines),
        listValidationRoutines: new ListValidationRoutinesController(
            sessions,
            listValidationRoutines,
        ),
        acceptRoutine: new AcceptRoutineController(sessions, acceptRoutine),
        rejectRoutine: new RejectRoutineController(sessions, rejectRoutine),
        getRoutine: new GetRoutineController(sessions, getRoutine),
        getRoutineParameters: new GetRoutineParametersController(
            sessions,
            getRoutineParameters,
        ),
        getRoutineValidationHistory:
            new GetRoutineValidationHistoryController(
                sessions,
                getRoutineValidationHistory,
            ),
        assignRoutine: new AssignRoutineController(sessions, assignRoutine), 
        changeAssignmentState: new ChangeAssignmentStateController( 
            sessions,
            changeAssignmentState,
        ),
        compareRoutines: new CompareRoutinesController(sessions, compareRoutines), 
        listValidatorRoutines: new ListValidatorRoutinesController( 
            sessions,
            listValidatorRoutines,
        ),
        listClientRoutines: new ListClientRoutinesController( 
            sessions,
            listClientRoutines,
        ),
    };
}
