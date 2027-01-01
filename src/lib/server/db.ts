import { promises as fs } from "fs";
import path from "path";
import { createSeedDatabase, type DatabaseSchema } from "./seed";

const DB_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DB_DIR, "db.json");

// قفل ساده در حافظه برای جلوگیری از تداخل نوشتن هم‌زمان
let writeQueue: Promise<unknown> = Promise.resolve();

async function ensureDbFile(): Promise<DatabaseSchema> {
  try {
    const raw = await fs.readFile(DB_FILE, "utf8");
    return JSON.parse(raw) as DatabaseSchema;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException)?.code;
    if (code === "ENOENT") {
      const seed = createSeedDatabase();
      await writeDbAtomic(seed);
      return seed;
    }
    throw err;
  }
}

async function writeDbAtomic(data: DatabaseSchema): Promise<void> {
  await fs.mkdir(DB_DIR, { recursive: true });
  const tempFile = `${DB_FILE}.tmp`;
  await fs.writeFile(tempFile, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(tempFile, DB_FILE);
}

/**
 * خواندن ایمن کل پایگاه داده JSON
 */
export async function readDb(): Promise<DatabaseSchema> {
  return ensureDbFile();
}

/**
 * تغییر اتمیک و سریالی پایگاه داده JSON
 */
export async function mutateDb<T>(mutator: (db: DatabaseSchema) => T | Promise<T>): Promise<T> {
  const run = async (): Promise<T> => {
    const db = await ensureDbFile();
    const result = await mutator(db);
    await writeDbAtomic(db);
    return result;
  };

  const next = writeQueue.then(run, run);
  writeQueue = next.catch(() => undefined);
  return next;
}
