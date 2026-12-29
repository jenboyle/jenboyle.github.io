import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import styles from "./FoodDiary.module.css";

const STORAGE_KEY = "food-diary-entries";

const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

type Day = (typeof days)[number];
type Entry = { id: string; food: string; points: number };
type Diary = Record<Day, Entry[]>;

function emptyDiary(): Diary {
  return Object.fromEntries(days.map((day) => [day, []])) as unknown as Diary;
}

function readDiary(): Diary {
  const diary = emptyDiary();
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    if (parsed && typeof parsed === "object") {
      for (const day of days) {
        const entries = (parsed as Record<string, unknown>)[day];
        if (Array.isArray(entries)) {
          diary[day] = entries.filter(
            (entry): entry is Entry =>
              !!entry &&
              typeof entry.id === "string" &&
              typeof entry.food === "string" &&
              typeof entry.points === "number" &&
              Number.isFinite(entry.points),
          );
        }
      }
    }
  } catch {
    // Start with an empty diary if storage is unavailable or invalid.
  }
  return diary;
}

function dayTotal(entries: Entry[]) {
  return entries.reduce((sum, entry) => sum + entry.points, 0);
}

function format(value: number) {
  return String(Math.round(value * 100) / 100);
}

function DayColumn({
  day,
  entries,
  onAdd,
  onRemove,
}: {
  day: Day;
  entries: Entry[];
  onAdd: (day: Day, food: string, points: number) => void;
  onRemove: (day: Day, id: string) => void;
}) {
  const [food, setFood] = useState("");
  const [points, setPoints] = useState("");

  function submit(event: FormEvent) {
    event.preventDefault();
    const value = Number(points);
    if (!food.trim() || points === "" || !Number.isFinite(value) || value < 0) {
      return;
    }
    onAdd(day, food.trim(), value);
    setFood("");
    setPoints("");
  }

  return (
    <section className={styles.day} aria-label={day}>
      <h2 className={styles.dayName}>{day}</h2>
      <div className={styles.columnHead}>
        <span>Food</span>
        <span>Pts</span>
      </div>
      <ul className={styles.entries}>
        {entries.map((entry) => (
          <li key={entry.id} className={styles.entry}>
            <span className={styles.food}>{entry.food}</span>
            <span className={styles.pts}>{format(entry.points)}</span>
            <button
              type="button"
              className={styles.remove}
              aria-label={`Remove ${entry.food} from ${day}`}
              onClick={() => onRemove(day, entry.id)}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
      <form className={styles.form} onSubmit={submit}>
        <input
          type="text"
          value={food}
          onChange={(e) => setFood(e.target.value)}
          placeholder="Food"
          aria-label={`${day} food`}
        />
        <input
          type="number"
          min="0"
          step="0.5"
          value={points}
          onChange={(e) => setPoints(e.target.value)}
          placeholder="Pts"
          aria-label={`${day} points`}
        />
        <button type="submit">Add</button>
      </form>
      <p className={styles.dayTotal}>
        Total <strong>{format(dayTotal(entries))}</strong>
      </p>
    </section>
  );
}

function FoodDiary() {
  const [diary, setDiary] = useState<Diary>(readDiary);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(diary));
    } catch {
      // The diary remains usable for this visit if storage is unavailable.
    }
  }, [diary]);

  function addEntry(day: Day, food: string, value: number) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setDiary((current) => ({
      ...current,
      [day]: [...current[day], { id, food, points: value }],
    }));
  }

  function removeEntry(day: Day, id: string) {
    setDiary((current) => ({
      ...current,
      [day]: current[day].filter((entry) => entry.id !== id),
    }));
  }

  function reset() {
    if (window.confirm("Clear the whole week?")) {
      setDiary(emptyDiary());
    }
  }

  const totals = days.map((day) => dayTotal(diary[day]));
  const weekTotal = totals.reduce((sum, total) => sum + total, 0);
  const activeDays = days.filter((day) => diary[day].length > 0).length;
  const average = activeDays ? weekTotal / activeDays : 0;

  return (
    <div className={styles.diary}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>WEEKLY POINTS</p>
          <h1>Food Diary</h1>
        </div>
        <button type="button" className={styles.reset} onClick={reset}>
          Reset week
        </button>
      </header>

      <div className={styles.week}>
        {days.map((day) => (
          <DayColumn
            key={day}
            day={day}
            entries={diary[day]}
            onAdd={addEntry}
            onRemove={removeEntry}
          />
        ))}
      </div>

      <footer className={styles.summary}>
        <p>
          Weekly total <strong>{format(weekTotal)}</strong>
        </p>
        <p>
          Daily average <strong>{format(average)}</strong>
          <span className={styles.note}> ({activeDays} days logged)</span>
        </p>
      </footer>
    </div>
  );
}

export default FoodDiary;
