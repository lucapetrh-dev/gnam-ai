import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { authorized } from "../../../access";
import { initial, validate } from "../../../diary/model";
let db: DatabaseSync;
function store() {
  if (!db) {
    const dir = process.env.DIARY_DIR || "data";
    mkdirSync(dir, { recursive: true });
    db = new DatabaseSync(dir + "/diary.sqlite");
    db.exec(
      "PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS diary(id INTEGER PRIMARY KEY, version INTEGER, body TEXT)",
    );
    db.prepare("INSERT OR IGNORE INTO diary VALUES(1,0,?)").run(
      JSON.stringify(initial),
    );
  }
  return db;
}
export async function GET(req: Request) {
  if (!(await authorized(req.headers)))
    return new Response(null, { status: 403 });
  const row = store().prepare("SELECT * FROM diary WHERE id=1").get()!;
  return Response.json(
    { version: row.version, state: JSON.parse(String(row.body)) },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
export async function PUT(req: Request) {
  const origin =
    process.env.NODE_ENV === "development"
      ? "http://" + req.headers.get("host")
      : "https://food.lucapetracca.com";
  if (req.headers.get("origin") !== origin || !(await authorized(req.headers)))
    return new Response(null, { status: 403 });
  let body, version;
  try {
    const input = await req.json();
    version = input.version;
    if (!Number.isSafeInteger(version)) throw Error();
    body = JSON.stringify(validate(input.state));
  } catch {
    return new Response(null, { status: 422 });
  }
  const result = store()
    .prepare(
      "UPDATE diary SET body=?,version=version+1 WHERE id=1 AND version=?",
    )
    .run(body, version);
  return new Response(null, { status: result.changes ? 204 : 409 });
}
