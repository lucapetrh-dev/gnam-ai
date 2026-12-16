import { DatabaseSync, backup } from "node:sqlite";
import { closeSync, openSync, unlinkSync } from "node:fs";
const [source, destination] = process.argv.slice(2);
if (!source || !destination)
  throw Error("Provide source and unused destination paths");
const db = new DatabaseSync(source, { readOnly: true });
closeSync(openSync(destination, "wx", 0o600));
try {
  await backup(db, destination);
  const copy = new DatabaseSync(destination);
  try {
    copy.exec("PRAGMA journal_mode=DELETE");
    if (copy.prepare("PRAGMA integrity_check").get().integrity_check !== "ok")
      throw Error("Invalid database");
    const { version, body } = copy
      .prepare("SELECT version,body FROM diary WHERE id=1")
      .get();
    const state = JSON.parse(body);
    if (
      !Number.isSafeInteger(version) ||
      !["foods", "meals", "goals", "water"].every((k) =>
        Array.isArray(state[k]),
      )
    )
      throw Error("Invalid diary");
    console.log("Verified diary version", version);
  } finally {
    copy.close();
  }
} catch (error) {
  unlinkSync(destination);
  throw error;
} finally {
  db.close();
}
