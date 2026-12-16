import { useState } from "react";
import { Food, portion, recipe } from "./model";
export default function Recipe({
  foods,
  item,
  save,
  remove,
  busy,
}: {
  foods: Food[];
  item?: Food;
  save: (food: Food) => void;
  remove: () => void;
  busy: boolean;
}) {
  const [rows, set] = useState(
    (item?.ingredients ?? []).map((food) => ({
      food,
      weight: String(food.grams),
    })),
  );
  const [yieldText, change] = useState(String(item?.grams ?? ""));
  const total = rows.reduce(
    (sum, r) => sum + (Number(r.weight) * r.food.values[0]) / r.food.grams,
    0,
  );
  const [error, warn] = useState(false);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        try {
          const result = recipe(
            String(new FormData(e.currentTarget).get("name")),
            Number(yieldText),
            rows.map((r) => portion(r.food, Number(r.weight))),
          );
          save({
            ...result,
            id: item?.id ?? result.id,
            favorite: item?.favorite ?? false,
          });
        } catch {
          warn(true);
        }
      }}
    >
      <label>
        Recipe name
        <input name="name" required maxLength={100} defaultValue={item?.name} />
      </label>
      <label>
        Add ingredient
        <select
          value=""
          onChange={(e) => {
            const f = foods.find((f) => f.id === e.target.value);
            if (f) set([...rows, { food: f, weight: String(f.grams) }]);
          }}
        >
          <option value="">Choose from library</option>
          {foods
            .filter((f) => f.id !== item?.id)
            .map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
        </select>
      </label>
      {!foods.length && <p>Save a food to your library first.</p>}
      {rows.map(({ food, weight }, i) => (
        <div className="row" key={i}>
          <label>
            {food.name} (g)
            <input
              type="number"
              step="any"
              min=".01"
              max="100000"
              required
              value={weight}
              onChange={(e) =>
                set(
                  rows.map((r, j) =>
                    i === j ? { ...r, weight: e.target.value } : r,
                  ),
                )
              }
            />
          </label>
          <button
            type="button"
            onClick={() => set(rows.filter((_, j) => i !== j))}
          >
            Remove
          </button>
        </div>
      ))}
      <label>
        Cooked yield (g)
        <input
          type="number"
          step="any"
          min=".01"
          max="100000"
          required
          value={yieldText}
          onChange={(e) => change(e.target.value)}
        />
      </label>
      <p>
        {Math.round(total)} kcal total{" "}
        {Number(yieldText) > 0 &&
          " · " +
            Math.round((total * 100) / Number(yieldText)) +
            " kcal per 100 g"}
      </p>
      {error && (
        <p role="alert">Check the name, weights and nutrient totals.</p>
      )}
      <button className="primary" disabled={!rows.length || busy}>
        Save recipe
      </button>
      {item && (
        <button type="button" onClick={remove}>
          Delete
        </button>
      )}
    </form>
  );
}
