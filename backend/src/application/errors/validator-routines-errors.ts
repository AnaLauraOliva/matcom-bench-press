import { ApplicationError } from "./application-errors.js";

export class ValidatorNotFoundError extends ApplicationError {
    readonly code = "VALIDATOR_NOT_FOUND";
    constructor(validatorId: number) {
        super(`No existe el revisor con id ${validatorId}.`);
    }
}
