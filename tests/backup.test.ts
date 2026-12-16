import { it, expect } from "vitest";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { initial } from "../src/diary/model";
it("restores a committed WAL entry and refuses to replace an existing diary", () => {
  const dir = mkdtempSync(tmpdir() + "/gnam-backup-");
  const source = dir + "/source",
    copy = dir + "/copy",
    restored = dir + "/restored";
  const db = new DatabaseSync(source);
  db.exec(
    "PRAGMA journal_mode=WAL;CREATE TABLE diary(id INTEGER PRIMARY KEY, version INTEGER, body TEXT)",
  );
  db.prepare("INSERT INTO diary VALUES(1,7,?)").run(JSON.stringify(initial));
  const run = (a: string, b: string) =>
    execFileSync(process.execPath, ["scripts/snapshot.mjs", a, b], {
      stdio: "pipe",
    });
  run(source, copy);
  run(copy, restored);
  const check = new DatabaseSync(restored, { readOnly: true });
  expect(check.prepare("SELECT version,body FROM diary").get()).toMatchObject({
    version: 7,
    body: JSON.stringify(initial),
  });
  expect(() => run(copy, source)).toThrow();
  check.close();
  db.close();
});
