import { it, expect } from "vitest";
import { recipe, portion, extras, validate, initial } from "../src/diary/model";
const base = {
  name: "Rice",
  grams: 100,
  id: "1",
  favorite: false,
  values: [400, 8, 90, 1],
  extra: [2, 0, null],
};
it("scales ingredients by cooked yield, retaining unknowns and zero", () => {
  const r = recipe("Bowl", 600, [portion(base, 200), base]);
  const serving = portion(r, 150);
  expect(serving.values[0]).toBe(300);
  expect(serving.extra).toEqual([1.5, 0, null]);
  expect(extras([base, { ...base, extra: undefined }])).toEqual([
    null,
    null,
    null,
  ]);
  expect(() => validate({ ...initial, foods: [{ ...r, grams: 0 }] })).toThrow();
  expect(() => recipe("Empty", 100, [])).toThrow();
});
