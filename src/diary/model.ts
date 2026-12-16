import { z } from "zod";
const values = z.array(z.number().min(0).max(1000000)).length(4);
const date = z.iso.date();
const id = z.string().min(1).max(64);
const ingredient = z.object({
  id,
  name: z.string().trim().min(1).max(100),
  grams: z.number().positive().max(100000),
  values,
  extra: z
    .array(z.number().nonnegative().max(1000000).nullable())
    .length(3)
    .optional(),
  favorite: z.boolean(),
});
const food = ingredient.extend({
  ingredients: z.array(ingredient).min(1).max(100).optional(),
});
function unique<T extends z.ZodType<{ id: string }>>(schema: T) {
  return z
    .array(schema)
    .refine((rows) => new Set(rows.map((r) => r.id)).size === rows.length);
}
const schema = z.object({
  foods: unique(food),
  meals: unique(food.extend({ date })),
  water: unique(
    z.object({ id, date, ml: z.number().int().positive().max(10000) }),
  ),
  goals: z.array(
    z.object({ date, values: values.refine((v) => v.every((n) => n > 0)) }),
  ),
});
export type State = z.infer<typeof schema>;
export type Food = z.infer<typeof food>;
export const validate = (s: unknown) => schema.parse(s);
export const initial: State = { foods: [], meals: [], water: [], goals: [] };
export function shift(date: string, n: number) {
  return new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10);
}
export function portion(f: Food, grams: number) {
  return {
    ...f,
    id: crypto.randomUUID(),
    grams,
    ingredients: undefined,
    extra: f.extra?.map((n) => (n === null ? null : (n * grams) / f.grams)),
    values: f.values.map((n) => (n * grams) / f.grams),
  };
}
export function day(s: State, date: string) {
  const meals = s.meals.filter((m) => m.date === date);
  const goals = s.goals
    .filter((g) => g.date <= date)
    .sort((a, b) => b.date.localeCompare(a.date))[0]?.values ?? [0, 0, 0, 0];
  const left = goals.map(
    (v, i) => v - meals.reduce((a, m) => a + m.values[i], 0),
  );
  const water = s.water.filter((w) => w.date === date);
  return { meals, goals, left, water, ml: water.reduce((a, w) => a + w.ml, 0) };
}
export const nutrients = ["Fiber (g)", "Sugar (g)", "Sodium (mg)"];
export function extras(items: Food[]) {
  return nutrients.map((_, i) =>
    items.length && items.every((f) => f.extra?.[i] != null)
      ? items.reduce((sum, f) => sum + f.extra![i]!, 0)
      : null,
  );
}
export function recipe(name: string, grams: number, ingredients: Food[]): Food {
  return food.parse({
    name,
    grams,
    ingredients,
    id: crypto.randomUUID(),
    favorite: false,
    extra: extras(ingredients),
    values: [0, 1, 2, 3].map((i) =>
      ingredients.reduce((sum, f) => sum + f.values[i], 0),
    ),
  });
}
