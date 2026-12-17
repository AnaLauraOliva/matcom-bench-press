import { ApplicationError } from "../shared/application-errors.js";

export class ValidatorNotFoundError extends ApplicationError {
    readonly code = "VALIDATOR_NOT_FOUND";
    constructor() {
        super("No existe el revisor solicitado.");
    }
}
