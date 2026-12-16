import { it, expect, vi } from "vitest";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { GET, PUT } from "../src/app/api/diary/route";
import { initial } from "../src/diary/model";
vi.mock("../src/access", () => ({ authorized: async () => true }));
it("prevents stale writes, cross-origin updates and invalid input", async () => {
  process.env.DIARY_DIR = mkdtempSync(tmpdir() + "/gnam-");
  const url = "https://food.lucapetracca.com";
  const put = (state: unknown, origin = url) =>
    PUT(
      new Request(url, {
        method: "PUT",
        headers: { origin },
        body: JSON.stringify({ version: 0, state }),
      }),
    );
  expect((await put(initial, "https://example.org")).status).toBe(403);
  expect((await put({})).status).toBe(422);
  expect((await put(initial)).status).toBe(204);
  expect((await put(initial)).status).toBe(409);
  expect(await (await GET(new Request(url))).json()).toEqual({
    version: 1,
    state: initial,
  });
});
