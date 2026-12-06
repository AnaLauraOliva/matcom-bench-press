import mongoose, {type Connection} from 'mongoose';

export async function connectMongo(uri:string): Promise<Connection> {
    return mongoose.createConnection(uri).asPromise();
}

// Cierra una conexión de MongoDB creada con connectMongo.
export async function closeMongo(connection: Connection): Promise<void> {
    await connection.close();
}