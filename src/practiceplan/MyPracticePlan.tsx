import { useEffect, useState, type DragEvent, type FormEvent } from "react";
import { practiceBucketIdeas } from "./practiceBucketIdeas";
import styles from "./MyPracticePlan.module.css";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;
type Day = (typeof DAYS)[number];
type PracticeItem = { id: string; name: string; day: Day; completed: boolean };
const IDEAS_KEY = "practice-planner-custom-ideas";
const WEEK_KEY = "practice-planner-week";

function readCustomIdeas(): string[] {
  try {
    const saved = localStorage.getItem(IDEAS_KEY);
    // The original practice page stored a JSON string inside localStorage.
    let data: unknown = JSON.parse(
      saved ?? localStorage.getItem("practice") ?? "[]",
    );
    if (typeof data === "string") data = JSON.parse(data);
    return Array.isArray(data)
      ? [
          ...new Set(
            data.filter(
              (item): item is string =>
                typeof item === "string" && !!item.trim(),
            ),
          ),
        ]
      : [];
  } catch {
    return [];
  }
}

function readWeek(): PracticeItem[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(WEEK_KEY) ?? "[]");
    if (!Array.isArray(data)) return [];
    const ids = new Set<string>();
    return data.filter((item): item is PracticeItem => {
      if (
        !item ||
        typeof item !== "object" ||
        typeof item.id !== "string" ||
        ids.has(item.id) ||
        typeof item.name !== "string" ||
        !item.name.trim() ||
        !DAYS.includes(item.day) ||
        typeof item.completed !== "boolean"
      )
        return false;
      ids.add(item.id);
      return true;
    });
  } catch {
    return [];
  }
}

function MyPracticePlan() {
  const [customIdeas, setCustomIdeas] = useState<string[]>(readCustomIdeas);
  const [week, setWeek] = useState<PracticeItem[]>(readWeek);
  const [newIdea, setNewIdea] = useState("");
  const [dragging, setDragging] = useState<string | null>(null);
  const [overDay, setOverDay] = useState<Day | null>(null);
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(IDEAS_KEY, JSON.stringify(customIdeas));
    } catch {
      /* Still usable for this visit. */
    }
  }, [customIdeas]);

  useEffect(() => {
    try {
      localStorage.setItem(WEEK_KEY, JSON.stringify(week));
    } catch {
      /* Still usable for this visit. */
    }
  }, [week]);

  function addToDay(name: string, day: Day) {
    if (week.some((item) => item.name === name && item.day === day)) {
      setAnnouncement(`${name} is already planned for ${day}.`);
      return;
    }
    setWeek((current) => [
      ...current,
      {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
        name,
        day,
        completed: false,
      },
    ]);
    setAnnouncement(`${name} added to ${day}.`);
  }

  function addIdea(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = newIdea.trim();
    if (!name) return;
    if (
      [...practiceBucketIdeas, ...customIdeas].some(
        (idea) => idea.toLowerCase() === name.toLowerCase(),
      )
    ) {
      setAnnouncement(`${name} is already in your ideas bucket.`);
      return;
    }
    setCustomIdeas((current) => [...current, name]);
    setNewIdea("");
    setAnnouncement(`${name} added to your ideas bucket.`);
  }

  function dropIdea(event: DragEvent<HTMLElement>, day: Day) {
    event.preventDefault();
    const name = event.dataTransfer.getData("text/plain");
    if ([...practiceBucketIdeas, ...customIdeas].includes(name))
      addToDay(name, day);
    setDragging(null);
    setOverDay(null);
  }

  const completedCount = week.filter((item) => item.completed).length;

  return (
    <div className={styles.planner}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Groovy Planning</p>
          <h1>My Practice Plan</h1>
          <p className={styles.intro}>
            Pick some ideas and make a plan for the week.
          </p>
        </div>
        <div className={styles.headerActions}>
          <p className={styles.progress}>
            <strong>
              {completedCount} / {week.length}
            </strong>{" "}
            practices done
          </p>
          <button
            type="button"
            className={styles.reset}
            onClick={() => {
              setWeek([]);
              setAnnouncement(
                "Your week has been cleared. Your ideas are still in the bucket.",
              );
            }}
          >
            Reset week
          </button>
        </div>
      </header>

      <section className={styles.bucket} aria-labelledby="ideas-heading">
        <div className={styles.bucketHeading}>
          <div>
            <p className={styles.sectionLabel}>GROOVY INSPIRATION</p>
            <h2 id="ideas-heading">Ideas bucket</h2>
            <p>
              Drag an idea onto a day, or use its menu to add it. Scroll the
              bucket for more ideas; they stay here to use again.
            </p>
          </div>
          <form className={styles.ideaForm} onSubmit={addIdea}>
            <label htmlFor="practice-idea">Add your own idea</label>
            <div className={styles.formRow}>
              <input
                id="practice-idea"
                value={newIdea}
                onChange={(event) => setNewIdea(event.target.value)}
                maxLength={60}
                placeholder="e.g. Learn a new song"
              />
              <button type="submit">Add idea</button>
            </div>
          </form>
        </div>
        <ul className={styles.ideas}>
          {[
            ...customIdeas.map((name) => ({ name, custom: true })),
            ...practiceBucketIdeas.map((name) => ({ name, custom: false })),
          ].map(({ name, custom }, index) => (
            <li
              className={styles.idea}
              key={`${custom ? "custom" : "suggested"}-${index}`}
              draggable
              onDragStart={(event) => {
                event.dataTransfer.setData("text/plain", name);
                event.dataTransfer.effectAllowed = "copy";
                setDragging(name);
              }}
              onDragEnd={() => {
                setDragging(null);
                setOverDay(null);
              }}
            >
              <div className={styles.ideaName}>
                <span aria-hidden="true" className={styles.grip}>
                  ⠿
                </span>
                <span>{name}</span>
                {custom && (
                  <button
                    type="button"
                    className={styles.removeIdea}
                    aria-label={`Remove ${name} from ideas`}
                    onClick={() =>
                      setCustomIdeas((current) =>
                        current.filter((idea) => idea !== name),
                      )
                    }
                  >
                    ×
                  </button>
                )}
              </div>
              <select
                aria-label={`Add ${name} to a day`}
                value=""
                onChange={(event) => {
                  if (event.target.value)
                    addToDay(name, event.target.value as Day);
                }}
              >
                <option value="">Add to a day…</option>
                {DAYS.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="week-heading">
        <div className={styles.boardHeading}>
          <div>
            <p className={styles.sectionLabel}>THIS WEEK</p>
            <h2 id="week-heading">Groovy practice plan</h2>
            <p>
              Choose what feels right for each day, then tick off your practice
              as you go.
            </p>
          </div>
        </div>
        <div className={styles.week}>
          {DAYS.map((day) => {
            const items = week.filter((item) => item.day === day);
            return (
              <section
                key={day}
                aria-label={day}
                className={`${styles.day} ${overDay === day ? styles.dayOver : ""}`}
                onDragOver={(event) => {
                  if (dragging) {
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "copy";
                    setOverDay(day);
                  }
                }}
                onDragLeave={(event) => {
                  if (
                    !event.currentTarget.contains(
                      event.relatedTarget as Node | null,
                    )
                  )
                    setOverDay(null);
                }}
                onDrop={(event) => dropIdea(event, day)}
              >
                <h3>{day}</h3>
                <div className={styles.dayContent}>
                  {items.length === 0 ? (
                    <p className={styles.empty}>
                      {dragging
                        ? "Drop idea here"
                        : "A fresh space for practice"}
                    </p>
                  ) : (
                    <ul className={styles.tasks}>
                      {items.map((item) => (
                        <li className={styles.task} key={item.id}>
                          <label
                            className={item.completed ? styles.completed : ""}
                          >
                            <input
                              type="checkbox"
                              checked={item.completed}
                              onChange={() =>
                                setWeek((current) =>
                                  current.map((entry) =>
                                    entry.id === item.id
                                      ? {
                                          ...entry,
                                          completed: !entry.completed,
                                        }
                                      : entry,
                                  ),
                                )
                              }
                            />
                            <span>{item.name}</span>
                          </label>
                          <button
                            type="button"
                            className={styles.removeTask}
                            aria-label={`Remove ${item.name} from ${day}`}
                            onClick={() =>
                              setWeek((current) =>
                                current.filter((entry) => entry.id !== item.id),
                              )
                            }
                          >
                            ×
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <p className={styles.dayCount}>
                  {items.length} {items.length === 1 ? "idea" : "ideas"}
                </p>
              </section>
            );
          })}
        </div>
      </section>
      <p className={styles.note}>
        Your plan is saved in this browser. Resetting the week keeps your ideas
        bucket.
      </p>
      <p className={styles.srOnly} role="status">
        {announcement}
      </p>
    </div>
  );
}

export default MyPracticePlan;
