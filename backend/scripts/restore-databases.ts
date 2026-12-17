/**
 * Restaura un respaldo completo de PostgreSQL y MongoDB.
 *
 * Uso:
 *   npm run db:restore -- --from backups/daily/<carpeta> --yes
 *   npm run db:restore -- --yes          # usa el respaldo más reciente
 *
 * Por seguridad exige `--yes` explícitamente. Antes de restaurar, detén el
 * backend para evitar conexiones abiertas durante el pg_restore.
 */

import "dotenv/config";
import { spawn } from "node:child_process";
import { createReadStream } from "node:fs";
import { access, readdir } from "node:fs/promises";
import path from "node:path";
import { pipeline } from "node:stream/promises";

const ROOT = path.resolve(import.meta.dirname, "../..");
const BACKUPS_ROOT = path.resolve(ROOT, process.env.BACKUP_DIR ?? "backups");
const args = process.argv.slice(2);
const fromIndex = args.indexOf("--from");
const fromArg = fromIndex >= 0 ? args[fromIndex + 1] : undefined;
const confirmed = args.includes("--yes");

if (fromIndex >= 0 && !fromArg) {
    console.error("Falta la ruta después de --from.");
    process.exitCode = 1;
} else if (!confirmed) {
    console.error(
        "La restauración reemplaza los datos actuales. Repite el comando con --yes.",
    );
    process.exitCode = 1;
} else {
    try {
        const backupDir = fromArg
            ? path.resolve(ROOT, fromArg)
            : await latestBackup();
        await restore(backupDir);
    } catch (error) {
        console.error(
            `No se pudo completar la restauración: ${
                error instanceof Error ? error.message : String(error)
            }`,
        );
        process.exitCode = 1;
    }
}

async function latestBackup(): Promise<string> {
    for (const type of ["daily", "weekly"]) {
        const root = path.join(BACKUPS_ROOT, type);
        const entries = await readdir(root, { withFileTypes: true }).catch(
            () => [],
        );
        const directories = entries
            .filter((entry) => entry.isDirectory())
            .map((entry) => entry.name)
            .sort()
            .reverse();
        const latest = directories[0];
        if (latest) return path.join(root, latest);
    }
    throw new Error(
        `No hay respaldos en ${path.relative(ROOT, BACKUPS_ROOT)}. Ejecuta "make db-backup".`,
    );
}

async function restore(backupDir: string): Promise<void> {
    const postgresFile = path.join(backupDir, "postgres.dump");
    const mongoFile = path.join(backupDir, "mongo.archive.gz");
    await ensureFile(postgresFile);
    await ensureFile(mongoFile);
    await ensureServicesRunning();

    console.log(`Restaurando desde ${path.relative(ROOT, backupDir)}`);
    await dockerFromFile(
        [
            "compose",
            "exec",
            "-T",
            "postgres",
            "sh",
            "-c",
            'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner --no-privileges',
        ],
        postgresFile,
        "pg_restore",
    );
    await dockerFromFile(
        [
            "compose",
            "exec",
            "-T",
            "mongo",
            "sh",
            "-c",
            'mongorestore --username "$MONGO_INITDB_ROOT_USERNAME" --password "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin --drop --archive --gzip',
        ],
        mongoFile,
        "mongorestore",
    );
    console.log("Restauración completada.");
}

async function ensureFile(file: string): Promise<void> {
    try {
        await access(file);
    } catch {
        throw new Error(`No existe el archivo de respaldo ${file}.`);
    }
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

async function dockerFromFile(
    args: string[],
    file: string,
    label: string,
): Promise<void> {
    const child = spawn("docker", args, {
        cwd: ROOT,
        stdio: ["pipe", "inherit", "pipe"],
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
        await pipeline(createReadStream(file), child.stdin);
        const code = await closed;
        if (code !== 0) {
            throw new Error(`${label} terminó con código ${code}:\n${stderr.trim()}`);
        }
    } catch (error) {
        await closed.catch(() => undefined);
        throw error;
    }
}
