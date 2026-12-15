import type { AssignmentState } from "../../domain/entities/assignment-state.js";
import type { IRoutineSummary } from "../../domain/entities/routine-summary.js";
import {
    type IRoutineSummaryResponse,
    toRoutineSummaryResponse,
} from "./routine-summary-response.js";

// Una rutina del listado de un cliente: el resumen de siempre más el estado de la asignación
export interface IClientAssignedRoutineResponse extends IRoutineSummaryResponse {
    readonly assignmentState: AssignmentState;
}

export function toClientAssignedRoutineResponse(
    summary: IRoutineSummary,
    assignmentState: AssignmentState,
): IClientAssignedRoutineResponse {
    return {
        ...toRoutineSummaryResponse(summary),
        assignmentState,
        active: assignmentState === "Activo",
    };
}
