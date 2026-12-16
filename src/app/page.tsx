"use client";
import { useEffect, useState } from "react";
import {
  Plus,
  ChevronLeft,
  ChevronRight,
  Heart,
  Utensils,
  BookOpen,
  SlidersHorizontal,
  Droplet,
  X,
  Copy,
  Trash2,
} from "lucide-react";
import { initial, day, shift, portion, Food, State } from "../diary/model";
import Recipe from "../diary/Recipe";
import { extras, nutrients } from "../diary/model";
const labels = ["Calories", "Protein", "Carbs", "Fat"],
  colors = ["#22251e", "#de6b61", "#e49a30", "#548ac7"];
const today = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Rome" }).format(
    new Date(),
  );
const uid = () => crypto.randomUUID();
const fmt = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(date + "T12:00Z").toLocaleDateString("en-GB", {
    ...options,
    timeZone: "UTC",
  });
export default function Home() {
  const [s, set] = useState(initial),
    [v, version] = useState(-1),
    [date, select] = useState(""),
    [modal, open] = useState(""),
    [food, edit] = useState<Food>(),
    [error, warn] = useState(""),
    [busy, lock] = useState(false),
    [query, search] = useState(""),
    [undo, remember] = useState<State>(),
    [week, move] = useState(0);
  useEffect(() => {
    select(today());
    fetch("/api/diary")
      .then(async (r) => {
        if (!r.ok) throw Error();
        const data = await r.json();
        set(data.state);
        version(data.version);
        if (!data.state.goals.length) open("Daily goals");
      })
      .catch(() => warn("Cannot open diary. Check your session and reload."));
  }, []);
  async function save(state: State, removed = false, stay = false) {
    if (busy) return;
    lock(true);
    warn("");
    try {
      const r = await fetch("/api/diary", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state, version: v }),
      });
      if (!r.ok) {
        warn(
          r.status === 409
            ? "Diary changed in another tab. Reload before editing."
            : r.status === 422
              ? "Check the amounts and try again."
              : "Session unavailable. Reload to reconnect.",
        );
        return;
      }
      remember(removed ? s : undefined);
      set(state);
      version(v + 1);
      if (!stay) open("");
    } catch {
      warn("Connection interrupted. Reload to check your diary.");
    } finally {
      lock(false);
    }
  }
  if (v < 0) return <main>{error || "Opening Gnam!…"}</main>;
  const d = day(s, date),
    start = shift(date, -((new Date(date).getUTCDay() + 6) % 7) + 7 * week);
  function show(title: string, item?: Food) {
    edit(item);
    open(title);
    search("");
    warn("");
  }
  const goal = modal === "Daily goals",
    water = modal === "Water",
    library = modal === "Library",
    log = modal === "Choose portion",
    meal = modal === "Edit meal";
  function submit(form: FormData) {
    const num = (key: string) => Number(form.get(key));
    const values = labels.map(num);
    if (goal)
      return save({
        ...s,
        goals: [...s.goals.filter((g) => g.date !== date), { date, values }],
      });
    if (water)
      return save({
        ...s,
        water: [{ date, id: uid(), ml: num("ml") }, ...s.water],
      });
    if (log)
      return save({
        ...s,
        meals: [{ ...portion(food!, num("grams")), date }, ...s.meals],
      });
    const item = {
      id: food?.id ?? uid(),
      name: String(form.get("name")),
      grams: num("grams"),
      values,
      extra: nutrients.map((k) => (form.get(k) === "" ? null : num(k))),
      favorite: food?.favorite ?? false,
    };
    if (modal === "Custom food" || modal === "Edit food")
      return save({
        ...s,
        foods: [item, ...s.foods.filter((f) => f.id !== item.id)],
      });
    save({
      ...s,
      foods: form.has("save") ? [{ ...item, id: uid() }, ...s.foods] : s.foods,
      meals: [{ ...item, date }, ...s.meals.filter((m) => m.id !== item.id)],
    });
  }
  return (
    <main>
      <header>
        <strong>Gnam!</strong>
        <button onClick={() => show("Library")}>
          <BookOpen /> Library
        </button>
        <button aria-label="Daily goals" onClick={() => show("Daily goals")}>
          <SlidersHorizontal />
        </button>
      </header>
      <section className="week">
        <button aria-label="Previous week" onClick={() => move(week - 1)}>
          <ChevronLeft />
        </button>
        {Array.from({ length: 7 }, (_, i) => {
          const a = shift(start, i);
          return (
            <button
              key={a}
              aria-pressed={a === date}
              onClick={() => {
                select(a);
                move(0);
              }}
            >
              {fmt(a, { weekday: "short" })}
              <b>{+a.slice(-2)}</b>
            </button>
          );
        })}
        <button aria-label="Next week" onClick={() => move(week + 1)}>
          <ChevronRight />
        </button>
      </section>
      <div className="title">
        <h1>{date === today() ? "Today" : fmt(date, { weekday: "long" })}</h1>
        <input
          aria-label="Diary date"
          type="date"
          value={date}
          onChange={(e) => {
            if (e.target.value) {
              select(e.target.value);
              move(0);
            }
          }}
        />
      </div>
      {!modal && error && <p role="alert">{error}</p>}
      <div className="grid">
        <div>
          <section className="metrics">
            {labels.map((label, i) => (
              <article key={label}>
                <div>
                  <b>
                    {d.goals[i]
                      ? Math.abs(Math.round(d.left[i])) + (i ? "g" : "")
                      : "—"}
                  </b>
                  {label} {d.left[i] < 0 ? "over" : "left"}
                  <small>
                    {Math.round(d.goals[i] - d.left[i])} / {d.goals[i] || "—"}{" "}
                    {i ? "g" : "kcal"}
                  </small>
                </div>
                <div
                  className="ring"
                  style={{
                    background:
                      "conic-gradient(" +
                      colors[i] +
                      " " +
                      (d.goals[i]
                        ? Math.min(100, 100 - (100 * d.left[i]) / d.goals[i])
                        : 0) +
                      "%,#eeefeb 0)",
                  }}
                >
                  <span>{!i && <Utensils />}</span>
                </div>
              </article>
            ))}
          </section>
          <section className="secondary">
            {extras(d.meals).map((n, i) => (
              <div key={i}>
                <small>{nutrients[i]}</small>
                <b>{n === null ? "—" : Number(n.toFixed(1))}</b>
              </div>
            ))}
          </section>
          <button className="water" onClick={() => show("Water")}>
            <Droplet />
            Water <b>{d.ml} ml</b>
            <Plus />
          </button>
        </div>
        <section className="list">
          <div className="title">
            <h2>Meals</h2>
            <button className="primary" onClick={() => show("Add meal")}>
              <Plus />
              Add meal
            </button>
          </div>
          {!d.meals.length && (
            <center>
              <Utensils />
              <h3>Your diary is empty</h3>Add a meal or choose from your
              library.
            </center>
          )}
          {d.meals.map((m) => (
            <div className="row" key={m.id}>
              <button className="entry" onClick={() => show("Edit meal", m)}>
                {m.name}
                <small>
                  {m.grams} g · {Math.round(m.values[0])} kcal
                </small>
              </button>
              <button
                aria-label="Repeat meal"
                onClick={() => show("Choose portion", m)}
              >
                <Copy />
              </button>
            </div>
          ))}
          {undo && <button onClick={() => save(undo)}>Undo deletion</button>}
        </section>
      </div>
      {modal && (
        <dialog
          open
          ref={(el) => {
            if (el && !el.matches(":modal")) {
              el.close();
              el.showModal();
            }
          }}
          onCancel={(e) => {
            e.preventDefault();
            if (s.goals.length) open("");
          }}
        >
          <div className="title">
            <h2>{modal}</h2>
            {!!s.goals.length && (
              <button aria-label="Close" onClick={() => open("")}>
                <X />
              </button>
            )}
          </div>
          {error && <p role="alert">{error}</p>}
          {modal === "Recipe" ? (
            <Recipe
              foods={s.foods}
              item={food}
              busy={busy}
              save={(item) =>
                save({
                  ...s,
                  foods: [item, ...s.foods.filter((f) => f.id !== item.id)],
                })
              }
              remove={() =>
                save(
                  { ...s, foods: s.foods.filter((f) => f.id !== food?.id) },
                  true,
                )
              }
            />
          ) : library ? (
            <>
              <input
                placeholder="Search foods and recipes"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              <button onClick={() => show("Custom food")}>
                <Plus />
                New food
              </button>
              <button onClick={() => show("Recipe")}>
                <Plus />
                New recipe
              </button>
              {[...s.foods]
                .sort((a, b) => Number(b.favorite) - Number(a.favorite))
                .filter((f) =>
                  f.name.toLowerCase().includes(query.toLowerCase()),
                )
                .map((f) => (
                  <div className="row" key={f.id}>
                    <button
                      aria-label="Favorite"
                      onClick={() =>
                        save(
                          {
                            ...s,
                            foods: s.foods.map((x) =>
                              x.id === f.id
                                ? { ...f, favorite: !f.favorite }
                                : x,
                            ),
                          },
                          false,
                          true,
                        )
                      }
                    >
                      <Heart fill={f.favorite ? "coral" : "none"} />
                    </button>
                    <button
                      className="entry"
                      onClick={() => show("Choose portion", f)}
                    >
                      {f.name}
                      <small>
                        {f.grams} g · {Math.round(f.values[0])} kcal
                      </small>
                    </button>
                    <button
                      onClick={() =>
                        show(f.ingredients ? "Recipe" : "Edit food", f)
                      }
                    >
                      Edit
                    </button>
                  </div>
                ))}
            </>
          ) : (
            <form
              key={modal}
              onSubmit={(e) => {
                e.preventDefault();
                submit(new FormData(e.currentTarget));
              }}
            >
              {goal && (
                <p>
                  Set your own daily targets from {date}. You can change them
                  anytime.
                </p>
              )}
              {modal === "Add meal" && (
                <button type="button" onClick={() => show("Library")}>
                  <BookOpen />
                  Choose from library
                </button>
              )}
              {water ? (
                <>
                  <label>
                    Millilitres
                    <input
                      name="ml"
                      type="number"
                      min="1"
                      max="10000"
                      required
                      defaultValue="250"
                    />
                  </label>
                  {[250, 500, 750].map((ml) => (
                    <button
                      type="button"
                      key={ml}
                      onClick={() =>
                        save({
                          ...s,
                          water: [{ date, id: uid(), ml }, ...s.water],
                        })
                      }
                    >
                      +{ml} ml
                    </button>
                  ))}
                  {d.water.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() =>
                        save(
                          { ...s, water: s.water.filter((x) => x.id !== w.id) },
                          true,
                        )
                      }
                    >
                      <Trash2 />
                      {w.ml} ml
                    </button>
                  ))}
                </>
              ) : (
                <>
                  {!goal && (
                    <>
                      {log ? (
                        <h3>{food?.name}</h3>
                      ) : (
                        <label>
                          Name
                          <input
                            name="name"
                            required
                            maxLength={100}
                            defaultValue={food?.name}
                          />
                        </label>
                      )}
                      <label>
                        {log ? "Portion" : "Total weight"} (g)
                        <input
                          required
                          type="number"
                          min=".01"
                          step="any"
                          name="grams"
                          defaultValue={food?.grams ?? 100}
                        />
                      </label>
                    </>
                  )}
                  {!log && (
                    <>
                      {!goal && <p>Enter totals for the full weight above.</p>}
                      <section className="fields">
                        {labels.map((l, i) => (
                          <label key={l}>
                            {l} ({i ? "g" : "kcal"})
                            <input
                              name={l}
                              required
                              type="number"
                              min={goal ? 1 : 0}
                              step="any"
                              defaultValue={
                                food?.values[i] ??
                                (d.goals[i] && goal ? d.goals[i] : undefined)
                              }
                            />
                          </label>
                        ))}
                      </section>
                    </>
                  )}
                  {!goal && !log && (
                    <details>
                      <summary>More nutrients · optional</summary>
                      {nutrients.map((k, i) => (
                        <label key={k}>
                          {k}
                          <input
                            name={k}
                            type="number"
                            min="0"
                            step="any"
                            defaultValue={food?.extra?.[i] ?? undefined}
                          />
                        </label>
                      ))}
                    </details>
                  )}
                  {(meal || modal === "Add meal") && (
                    <label>
                      <input type="checkbox" name="save" /> Save to library
                    </label>
                  )}
                </>
              )}
              <button className="primary" disabled={busy}>
                {log ? "Log portion" : "Save"}
              </button>
              {food && !log && (
                <button
                  type="button"
                  onClick={() =>
                    save(
                      meal
                        ? {
                            ...s,
                            meals: s.meals.filter((m) => m.id !== food.id),
                          }
                        : {
                            ...s,
                            foods: s.foods.filter((f) => f.id !== food.id),
                          },
                      true,
                    )
                  }
                >
                  Delete
                </button>
              )}
            </form>
          )}
        </dialog>
      )}
    </main>
  );
}
