/**
 * Respaldo completo de PostgreSQL y MongoDB.
 *
 * Uso:
 *   npm run db:backup           # respaldo diario (retención: 30 días)
 *   npm run db:backup:weekly    # respaldo semanal (retención: 12 semanas)
 *
 * Los archivos se guardan en `backups/daily` o `backups/weekly`, dentro de la
 * raíz del repositorio. Cada respaldo es un directorio con:
 *   - postgres.dump: pg_dump en formato custom.
 *   - mongo.archive.gz: mongodump comprimido.
 *   - metadata.json: fecha, bases de datos y tamaños.
 *
 * Requiere Docker Compose con los servicios `postgres` y `mongo` en marcha.
 */

import "dotenv/config";
import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdir, readdir, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";

const ROOT = path.resolve(import.meta.dirname, "../..");
const BACKUPS_ROOT = path.resolve(ROOT, process.env.BACKUP_DIR ?? "backups");
const WEEKLY = process.argv.includes("--weekly");
const KEEP_DAILY_DAYS = 30;
const KEEP_WEEKLY_WEEKS = 12;
const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;

const backupType = WEEKLY ? "weekly" : "daily";
const targetRoot = path.join(BACKUPS_ROOT, backupType);
const createdAt = new Date();
const targetDir = path.join(targetRoot, directoryStamp(createdAt));

const postgresDatabase = databaseName(
    requiredEnv("DATABASE_URL"),
    "DATABASE_URL",
);
const mongoDatabase = databaseName(requiredEnv("MONGODB_URI"), "MONGODB_URI");

try {
    await ensureServicesRunning();
    await mkdir(targetDir, { recursive: true });

    const postgresFile = path.join(targetDir, "postgres.dump");
    const mongoFile = path.join(targetDir, "mongo.archive.gz");

    console.log(`Creando respaldo ${backupType} en ${targetDir}`);
    await dockerToFile(
        [
            "compose",
            "exec",
            "-T",
            "postgres",
            "sh",
            "-c",
            'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --no-owner --no-privileges',
        ],
        postgresFile,
        "pg_dump",
    );
    await dockerToFile(
        [
            "compose",
            "exec",
            "-T",
            "-e",
            `MONGO_DB=${mongoDatabase}`,
            "mongo",
            "sh",
            "-c",
            'mongodump --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --db "$MONGO_DB" --archive --gzip',
        ],
        mongoFile,
        "mongodump",
    );

    const [postgresSize, mongoSize] = await Promise.all([
        fileSize(postgresFile),
        fileSize(mongoFile),
    ]);
    await writeFile(
        path.join(targetDir, "metadata.json"),
        `${JSON.stringify(
            {
                type: backupType,
                createdAt: createdAt.toISOString(),
                postgresDatabase,
                mongoDatabase,
                files: {
                    postgres: { name: "postgres.dump", bytes: postgresSize },
                    mongo: { name: "mongo.archive.gz", bytes: mongoSize },
                },
            },
            null,
            2,
        )}\n`,
    );

    const removed = await prune(
        targetRoot,
        WEEKLY ? KEEP_WEEKLY_WEEKS * WEEK_MS : KEEP_DAILY_DAYS * DAY_MS,
    );

    console.log(`PostgreSQL: ${formatBytes(postgresSize)}`);
    console.log(`MongoDB:    ${formatBytes(mongoSize)}`);
    console.log(`Respaldo completado: ${path.relative(ROOT, targetDir)}`);
    if (removed.length > 0) {
        console.log(`Respaldos antiguos eliminados: ${removed.join(", ")}`);
    }
} catch (error) {
    console.error(
        `No se pudo completar el respaldo: ${
            error instanceof Error ? error.message : String(error)
        }`,
    );
    process.exitCode = 1;
}

function requiredEnv(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(
            `Falta ${name}. Ejecuta el script desde backend/ con backend/.env configurado.`,
        );
    }
    return value;
}

function databaseName(uri: string, variable: string): string {
    const name = new URL(uri).pathname.replace(/^\//, "");
    if (!name) {
        throw new Error(`${variable} no incluye el nombre de la base de datos.`);
    }
    return name;
}

function directoryStamp(date: Date): string {
    return date.toISOString().replace(/[:.]/g, "-");
}

async function ensureServicesRunning(): Promise<void> {
    const services = await dockerCapture([
        "compose",
        "ps",
        "--services",
        "--status",
        "running",
    ]);
    for (const service of ["postgres", "mongo"]) {
        if (!services.split(/\r?\n/).includes(service)) {
            throw new Error(
                `El servicio ${service} no está en marcha. Ejecuta "make start" o "docker compose up -d".`,
            );
        }
    }
}

function dockerCapture(args: string[]): Promise<string> {
    return new Promise((resolve, reject) => {
        const child = spawn("docker", args, {
            cwd: ROOT,
            stdio: ["ignore", "pipe", "pipe"],
        });
        let stdout = "";
        let stderr = "";
        child.stdout.on("data", (chunk: Buffer) => {
            stdout += chunk.toString();
        });
        child.stderr.on("data", (chunk: Buffer) => {
            stderr += chunk.toString();
        });
        child.on("error", reject);
        child.on("close", (code) => {
            if (code === 0) resolve(stdout);
            else reject(new Error(`docker ${args.join(" ")}: ${stderr.trim()}`));
        });
    });
}

async function dockerToFile(
    args: string[],
    file: string,
    label: string,
): Promise<void> {
    const child = spawn("docker", args, {
        cwd: ROOT,
        stdio: ["ignore", "pipe", "pipe"],
    });
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => {
        stderr += chunk.toString();
    });
    const closed = new Promise<number | null>((resolve, reject) => {
        child.on("error", reject);
        child.on("close", resolve);
    });

    try {
        await pipeline(child.stdout, createWriteStream(file));
        const code = await closed;
        if (code !== 0) {
            throw new Error(`${label} terminó con código ${code}:\n${stderr.trim()}`);
        }
    } catch (error) {
        await closed.catch(() => undefined);
        await rm(file, { force: true });
        throw error;
    }
}

async function fileSize(file: string): Promise<number> {
    return (await stat(file)).size;
}

async function prune(root: string, maxAgeMs: number): Promise<string[]> {
    const entries = await readdir(root, { withFileTypes: true }).catch(() => []);
    const cutoff = Date.now() - maxAgeMs;
    const removed: string[] = [];
    for (const entry of entries) {
        if (!entry.isDirectory()) continue;
        const directory = path.join(root, entry.name);
        const info = await stat(directory);
        if (info.mtimeMs < cutoff) {
            await rm(directory, { recursive: true, force: true });
            removed.push(entry.name);
        }
    }
    return removed;
}

function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    const units = ["KB", "MB", "GB"];
    let value = bytes / 1024;
    let unit = units[0];
    for (let index = 1; index < units.length && value >= 1024; index += 1) {
        value /= 1024;
        unit = units[index];
    }
    return `${value.toFixed(1)} ${unit}`;
}
