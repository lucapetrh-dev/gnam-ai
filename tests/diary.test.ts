import { it, expect } from "vitest";
import { day, portion, validate, initial, shift } from "../src/diary/model";
import { authorized } from "../src/access";
const date = "2026-03-29";
const food = {
  id: "a",
  name: "Pasta",
  values: [1200, 40, 200, 20],
  grams: 600,
  favorite: false,
};
it("scales a recipe without changing history", () => {
  const meal = { ...portion(food, 150), date };
  const state = {
    ...initial,
    meals: [meal],
    goals: [
      { date, values: [780, 50, 100, 30] },
      { date: "2026-03-30", values: [900, 50, 100, 30] },
    ],
  };
  validate(state);
  expect(day(state, date).left).toEqual([480, 40, 50, 25]);
  expect(day(state, shift(date, 1)).left[0]).toBe(900);
  expect(() => validate({ ...state, meals: [meal, meal] })).toThrow();
  expect(() =>
    validate({ ...state, foods: [{ ...food, grams: 0 }] }),
  ).toThrow();
});
it("rejects unverified sessions", async () => {
  expect(await authorized(new Headers({ host: "food.lucapetracca.com" }))).toBe(
    false,
  );
});
