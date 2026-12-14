import { MuscleGroupChecker } from "../application/services/muscle-group-checker.js";
import { RoutineAccessChecker } from "../application/services/routine-access-checker.js";
import { RoutineStructureNameResolver } from "../application/services/routine-structure-name-resolver.js";
import { ChangeAssignmentStateInteractor } from "../application/use-cases/change-assignment-state/change-assignment-state-interactor.js";
import { ListClientRoutinesInteractor } from "../application/use-cases/list-client-routines/list-client-routines-interactor.js";
import { CompareRoutinesInteractor } from "../application/use-cases/compare-routines/compare-routines-interactor.js";
import { AssignRoutineInteractor } from "../application/use-cases/assign-routine/assign-routine-interactor.js";
import { AcceptRoutineInteractor } from "../application/use-cases/accept-routine/accept-routine-interactor.js";
import { CreateManualRoutineInteractor } from "../application/use-cases/create-manual-routine/create-manual-routine-interactor.js";
import { DeleteRoutineInteractor } from "../application/use-cases/delete-routine/delete-routine-interactor.js";
import { UpdateManualRoutineInteractor } from "../application/use-cases/update-manual-routine/update-manual-routine-interactor.js";
import { GenerateRoutineInteractor } from "../application/use-cases/generate-routine/generate-routine-interactor.js";
import { GetRoutineParametersInteractor } from "../application/use-cases/get-routine-parameters/get-routine-parameters-interactor.js";
import { GetRoutineValidationHistoryInteractor } from "../application/use-cases/get-routine-validation-history/get-routine-validation-history-interactor.js";
import { GetRoutineInteractor } from "../application/use-cases/get-routine/get-routine-interactor.js";
import { ListRoutinesInteractor } from "../application/use-cases/list-routines/list-routines-interactor.js";
import { ListValidatorRoutinesInteractor } from "../application/use-cases/list-validator-routines/list-validator-routines-interactor.js";
import { ListValidationRoutinesInteractor } from "../application/use-cases/list-validation-routines/list-validation-routines-interactor.js";
import { RejectRoutineInteractor } from "../application/use-cases/reject-routine/reject-routine-interactor.js";
import { RegenerateRoutineInteractor } from "../application/use-cases/regenerate-routine/regenerate-routine-interactor.js";
import { ManualRoutinePolicy } from "../domain/policies/manual-routine-policy.js";
import { RoutineAccessPolicy } from "../domain/policies/routine-access-policy.js";
import { ValidatorRoutinesPolicy } from "../domain/policies/validator-routines-policy.js";
import { ValidationAccessPolicy } from "../domain/policies/validation-access-policy.js";
import { RoutineComparisonPolicy } from "../domain/policies/routine-comparison-policy.js";
import { RoutineBalanceAnalyzer } from "../domain/services/routine-balance-analyzer.js";
import { RoutineAssignmentPolicy } from "../domain/policies/routine-assignment-policy.js";
import { RoutineGenerationPolicy } from "../domain/policies/routine-generation-policy.js";
import { RoutineGenerator } from "../domain/services/routine-generator.js";
import type { IAssignableClientGateway } from "../application/gateways/assignable-client-gateway.js";
import type { ExerciseGateway } from "../application/gateways/exercise-gateway.js";
import type { MuscleGroupGateway } from "../application/gateways/muscle-group-gateway.js";
import type { IRoutineAssignmentGateway } from "../application/gateways/routine-assignment-gateway.js";
import type { IRoutineAssignmentRequestGateway } from "../application/gateways/routine-assignment-request-gateway.js";
import type { IRoutineCompositionGateway } from "../application/gateways/routine-composition-gateway.js";
import type { IRoutineGateway } from "../application/gateways/routine-gateway.js";
import type { IValidatorRoutinesGateway } from "../application/gateways/validator-routines-gateway.js";
import type { IRoutineStructureGateway } from "../application/gateways/routine-structure-gateway.js";
import { AcceptRoutineController } from "../interfaces/controllers/accept-routine-controller.js";
import { ChangeAssignmentStateController } from "../interfaces/controllers/change-assignment-state-controller.js";
import { ListClientRoutinesController } from "../interfaces/controllers/list-client-routines-controller.js";
import { CompareRoutinesController } from "../interfaces/controllers/compare-routines-controller.js";
import { AssignRoutineController } from "../interfaces/controllers/assign-routine-controller.js";
import { CreateManualRoutineController } from "../interfaces/controllers/create-manual-routine-controller.js";
import { DeleteRoutineController } from "../interfaces/controllers/delete-routine-controller.js";
import { UpdateManualRoutineController } from "../interfaces/controllers/update-manual-routine-controller.js";
import { GenerateRoutineController } from "../interfaces/controllers/generate-routine-controller.js";
import { GetRoutineParametersController } from "../interfaces/controllers/get-routine-parameters-controller.js";
import { GetRoutineValidationHistoryController } from "../interfaces/controllers/get-routine-validation-history-controller.js";
import { GetRoutineController } from "../interfaces/controllers/get-routine-controller.js";
import { ListRoutinesController } from "../interfaces/controllers/list-routines-controller.js";
import { ListValidatorRoutinesController } from "../interfaces/controllers/list-validator-routines-controller.js";
import { ListValidationRoutinesController } from "../interfaces/controllers/list-validation-routines-controller.js";
import { RejectRoutineController } from "../interfaces/controllers/reject-routine-controller.js";
import { RegenerateRoutineController } from "../interfaces/controllers/regenerate-routine-controller.js";
import type { SessionResolver } from "../interfaces/http/session-resolver.js";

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
