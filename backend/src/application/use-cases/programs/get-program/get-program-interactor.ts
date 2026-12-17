import { toProgramDetailResponse } from "../../../models/programs/program-detail-response.js";
import { ProgramDetailLoader } from "../../../services/programs/program-detail-loader.js";
import {
    IGetProgramInputBoundary,
    IGetProgramOutputBoundary,
    IGetProgramRequest,
} from "./get-program-boundaries.js";

// Consulta el detalle de un programa (incluye grupos musculares del ciclo)
export class GetProgramInteractor implements IGetProgramInputBoundary {
    constructor(private readonly loader: ProgramDetailLoader) {}
    async execute(request: IGetProgramRequest, output: IGetProgramOutputBoundary): Promise<void> {
        const result = await this.loader.load(request.actor, request.programId);
        if (!result.loaded) {
            output.presentFailure(result.failure);
            return;
        }
        output.presentSuccess({ program: toProgramDetailResponse(result.detail) });
    }
}
