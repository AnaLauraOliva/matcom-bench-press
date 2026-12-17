import type { NewUser, IUser, IUserChanges } from "../../../domain/entities/users/user.js";

export interface IUserGateway {
    findByEmail (email: string): Promise<IUser | null>;

    create(newUser: NewUser): Promise<IUser>;

    // Actualiza los datos comunes y los específicos del rol. Devuelve null si
    // el usuario dejó de existir entre la comprobación de acceso y la escritura.
    updateById(idUser: number, changes: IUserChanges): Promise<IUser | null>;
}