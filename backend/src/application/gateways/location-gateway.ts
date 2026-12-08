import { ILocation, ILocationData } from "../../domain/entities/location.js";
// Contrato de acceso a las sedes
export interface ILocationGateway {
    existsById(idLocation: number): Promise<boolean>;
    findAll(): Promise<ILocation[]>;
    create(newLocation: ILocationData): Promise<ILocation>;
    existsByName(locationName:string): Promise<boolean>;
}