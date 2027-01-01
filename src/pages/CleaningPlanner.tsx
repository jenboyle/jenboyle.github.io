import { useEffect, useState, type FormEvent } from "react";
import {
  biweeklyTasks,
  dailyTasksForDay,
  days,
  monthlyBucketTasks,
  weeklyBucketTasks,
  weeklyTasks,
  type BiweeklyWeek,
  type Day,
} from "../components/cleanandtidy/plannerTasks";
import styles from "./CleaningPlanner.module.css";

const STORAGE_KEY = "cleaning-planner-completed";
const ASSIGNMENTS_KEY = "cleaning-planner-weekly-assignments";
const BIWEEKLY_ASSIGNMENTS_KEY = "cleaning-planner-biweekly-assignments";
const BIWEEKLY_WEEK_KEY = "cleaning-planner-biweekly-week";
const MONTHLY_COMPLETED_KEY = "cleaning-planner-monthly-completed";
const MONTHLY_ASSIGNMENTS_KEY = "cleaning-planner-monthly-assignments";
const CUSTOM_TASKS_KEY = "cleaning-planner-custom-tasks";
const WEEK_NOTES_KEY = "cleaning-planner-week-notes";
const WEEKDAY_FLEXIBLE_TASK_GOAL = 2;
type Assignments = Partial<Record<string, Day>>;
type WeekNote = { id: string; text: string };
type CustomTask = {
  id: string;
  name: string;
  day: Day;
  important: boolean;
};

function readWeekNotes(): WeekNote[] {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(WEEK_NOTES_KEY) ?? "[]",
    );
    if (!Array.isArray(stored)) return [];
    const ids = new Set<string>();
    return stored.flatMap((note): WeekNote[] => {
      if (
        !note ||
        typeof note !== "object" ||
        typeof note.id !== "string" ||
        !/^note-[a-z0-9]+$/.test(note.id) ||
        ids.has(note.id) ||
        typeof note.text !== "string" ||
        !note.text.trim()
      )
        return [];
      ids.add(note.id);
      return [{ id: note.id, text: note.text }];
    });
  } catch {
    return [];
  }
}

function readCustomTasks(): CustomTask[] {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(CUSTOM_TASKS_KEY) ?? "[]",
    );
    if (!Array.isArray(stored)) return [];
    const ids = new Set<string>();
    return stored.flatMap((task): CustomTask[] => {
      if (
        !task ||
        typeof task !== "object" ||
        typeof task.id !== "string" ||
        !/^custom-[a-z0-9]+$/.test(task.id) ||
        ids.has(task.id) ||
        typeof task.name !== "string" ||
        !task.name.trim() ||
        !days.includes(task.day) ||
        typeof task.important !== "boolean"
      )
        return [];
      ids.add(task.id);
      // Move previously saved times into the name before removing the old fields.
      const start =
        typeof task.startTime === "string" && isValidTime(task.startTime)
          ? task.startTime
          : "";
      const end =
        typeof task.endTime === "string" && isValidTime(task.endTime)
          ? task.endTime
          : "";
      const time =
        start && end
          ? `${start}–${end}`
          : start
            ? `from ${start}`
            : end
              ? `until ${end}`
              : "";
      return [
        {
          id: task.id,
          name: time ? `${task.name} (${time})` : task.name,
          day: task.day,
          important: task.important,
        },
      ];
    });
  } catch {
    return [];
  }
}

function isValidTime(value: string): boolean {
  return value === "" || /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function readAssignments(
  storageKey: string,
  tasks: { id: string }[],
): Assignments {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(storageKey) ?? "{}",
    );
    if (!stored || typeof stored !== "object" || Array.isArray(stored))
      return {};
    const result: Assignments = {};
    for (const task of tasks) {
      const day = (stored as Record<string, unknown>)[task.id];
      if (
        typeof day === "string" &&
        days.some((validDay) => validDay === day)
      ) {
        result[task.id] = day as Day;
      }
    }
    return result;
  } catch {
    return {};
  }
}

function readCompletedTasks(key = STORAGE_KEY): string[] {
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(stored)
      ? stored.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function readBiweeklyWeek(): BiweeklyWeek {
  try {
    return localStorage.getItem(BIWEEKLY_WEEK_KEY) === "B" ? "B" : "A";
  } catch {
    return "A";
  }
}

function currentDay(): Day {
  return days[(new Date().getDay() + 6) % days.length];
}

function CleaningPlanner() {
  const [today, setToday] = useState<Day>(currentDay);
  const [biweeklyWeek, setBiweeklyWeek] =
    useState<BiweeklyWeek>(readBiweeklyWeek);
  const [completed, setCompleted] = useState<string[]>(readCompletedTasks);
  const [assignments, setAssignments] = useState<Assignments>(() =>
    readAssignments(ASSIGNMENTS_KEY, weeklyBucketTasks),
  );
  const [biweeklyAssignments, setBiweeklyAssignments] = useState<Assignments>(
    () => readAssignments(BIWEEKLY_ASSIGNMENTS_KEY, biweeklyTasks),
  );
  const [monthlyCompleted, setMonthlyCompleted] = useState<string[]>(() =>
    readCompletedTasks(MONTHLY_COMPLETED_KEY),
  );
  const [monthlyAssignments, setMonthlyAssignments] = useState<Assignments>(
    () => readAssignments(MONTHLY_ASSIGNMENTS_KEY, monthlyBucketTasks),
  );
  const [customTasks, setCustomTasks] = useState<CustomTask[]>(readCustomTasks);
  const [weekNotes, setWeekNotes] = useState<WeekNote[]>(readWeekNotes);
  const [noteText, setNoteText] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [customName, setCustomName] = useState("");
  const [customDay, setCustomDay] = useState<Day>("Monday");
  const [important, setImportant] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const activeBiweeklyTasks = biweeklyTasks.filter(
    (task) => task.week === biweeklyWeek,
  );
  const scheduledIds = new Set(
    days.flatMap((day) => [
      ...dailyTasksForDay(day).map((task) => `${day}-${task.id}`),
      ...weeklyTasks
        .filter((task) => task.day === day)
        .map((task) => `${day}-${task.id}`),
      ...weeklyBucketTasks
        .filter((task) => assignments[task.id] === day)
        .map((task) => `${day}-bucket-${task.id}`),
      ...activeBiweeklyTasks
        .filter((task) => biweeklyAssignments[task.id] === day)
        .map((task) => `${day}-biweekly-${task.id}`),
      ...customTasks
        .filter((task) => task.day === day)
        .map((task) => `${day}-${task.id}`),
    ]),
  );
  const scheduledMonthlyIds = new Set(
    days.flatMap((day) =>
      monthlyBucketTasks
        .filter((task) => monthlyAssignments[task.id] === day)
        .map((task) => `${day}-monthly-${task.id}`),
    ),
  );
  const totalTasks = scheduledIds.size + scheduledMonthlyIds.size;
  const completedCount =
    completed.filter((id) => scheduledIds.has(id)).length +
    monthlyCompleted.filter((id) => scheduledMonthlyIds.has(id)).length;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function updateToday() {
      clearTimeout(timer);
      const now = new Date();
      setToday(days[(now.getDay() + 6) % days.length]);
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      timer = setTimeout(updateToday, midnight.getTime() - now.getTime());
    }
    updateToday();
    window.addEventListener("focus", updateToday);
    document.addEventListener("visibilitychange", updateToday);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", updateToday);
      document.removeEventListener("visibilitychange", updateToday);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(completed));
    } catch {
      // The planner remains usable for this visit if storage is unavailable.
    }
  }, [completed]);

  useEffect(() => {
    try {
      localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(assignments));
    } catch {
      // The planner remains usable for this visit if storage is unavailable.
    }
  }, [assignments]);

  useEffect(() => {
    try {
      localStorage.setItem(
        BIWEEKLY_ASSIGNMENTS_KEY,
        JSON.stringify(biweeklyAssignments),
      );
    } catch {
      // The planner remains usable for this visit if storage is unavailable.
    }
  }, [biweeklyAssignments]);

  useEffect(() => {
    try {
      localStorage.setItem(BIWEEKLY_WEEK_KEY, biweeklyWeek);
    } catch {
      // The planner remains usable for this visit if storage is unavailable.
    }
  }, [biweeklyWeek]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_TASKS_KEY, JSON.stringify(customTasks));
    } catch {
      // The planner remains usable for this visit if storage is unavailable.
    }
  }, [customTasks]);

  useEffect(() => {
    try {
      localStorage.setItem(WEEK_NOTES_KEY, JSON.stringify(weekNotes));
    } catch {
      // The planner remains usable for this visit if storage is unavailable.
    }
  }, [weekNotes]);

  useEffect(() => {
    try {
      localStorage.setItem(
        MONTHLY_COMPLETED_KEY,
        JSON.stringify(monthlyCompleted),
      );
    } catch {
      // The planner remains usable for this visit if storage is unavailable.
    }
  }, [monthlyCompleted]);

  useEffect(() => {
    try {
      localStorage.setItem(
        MONTHLY_ASSIGNMENTS_KEY,
        JSON.stringify(monthlyAssignments),
      );
    } catch {
      // The planner remains usable for this visit if storage is unavailable.
    }
  }, [monthlyAssignments]);

  function toggleTask(id: string) {
    setCompleted((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  function clearNoteForm() {
    setNoteText("");
    setEditingNoteId(null);
  }

  function saveWeekNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = noteText.trim();
    if (!text) return;
    if (editingNoteId) {
      setWeekNotes((current) =>
        current.map((note) =>
          note.id === editingNoteId ? { ...note, text } : note,
        ),
      );
    } else {
      const id = `note-${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
      setWeekNotes((current) => [...current, { id, text }]);
    }
    clearNoteForm();
  }

  function editWeekNote(note: WeekNote) {
    setEditingNoteId(note.id);
    setNoteText(note.text);
    document.getElementById("week-note-text")?.focus();
  }

  function deleteWeekNote(note: WeekNote) {
    setWeekNotes((current) => current.filter((item) => item.id !== note.id));
    if (editingNoteId === note.id) clearNoteForm();
  }

  function clearCustomForm() {
    setCustomName("");
    setCustomDay("Monday");
    setImportant(false);
    setEditingId(null);
  }

  function saveCustomTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = customName.trim();
    if (!name) return;
    const existing = customTasks.find((task) => task.id === editingId);
    const id =
      existing?.id ??
      `custom-${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`;
    const task: CustomTask = { id, name, day: customDay, important };
    setCustomTasks((current) =>
      existing
        ? current.map((item) => (item.id === id ? task : item))
        : [...current, task],
    );
    if (existing && existing.day !== customDay) {
      const oldId = `${existing.day}-${id}`;
      setCompleted((current) =>
        current.includes(oldId)
          ? [...current.filter((item) => item !== oldId), `${customDay}-${id}`]
          : current,
      );
    }
    clearCustomForm();
  }

  function editCustomTask(task: CustomTask) {
    setEditingId(task.id);
    setCustomName(task.name);
    setCustomDay(task.day);
    setImportant(task.important);
    document.getElementById("custom-task-name")?.focus();
  }

  function deleteCustomTask(task: CustomTask) {
    setCustomTasks((current) => current.filter((item) => item.id !== task.id));
    setCompleted((current) =>
      current.filter((id) => id !== `${task.day}-${task.id}`),
    );
    if (editingId === task.id) clearCustomForm();
  }

  function assignTask(taskId: string, day: Day | "") {
    const oldDay = assignments[taskId];
    setAssignments((current) => {
      const next = { ...current };
      if (day) next[taskId] = day;
      else delete next[taskId];
      return next;
    });
    if (oldDay) {
      const oldId = `${oldDay}-bucket-${taskId}`;
      setCompleted((current) => {
        if (!current.includes(oldId)) return current;
        const remaining = current.filter((item) => item !== oldId);
        return day ? [...remaining, `${day}-bucket-${taskId}`] : remaining;
      });
    }
  }

  function assignBiweeklyTask(taskId: string, day: Day | "") {
    const oldDay = biweeklyAssignments[taskId];
    setBiweeklyAssignments((current) => {
      const next = { ...current };
      if (day) next[taskId] = day;
      else delete next[taskId];
      return next;
    });
    if (oldDay) {
      const oldId = `${oldDay}-biweekly-${taskId}`;
      setCompleted((current) => {
        if (!current.includes(oldId)) return current;
        const remaining = current.filter((item) => item !== oldId);
        return day ? [...remaining, `${day}-biweekly-${taskId}`] : remaining;
      });
    }
  }

  function resetWeek() {
    setBiweeklyWeek((current) => (current === "A" ? "B" : "A"));
    setCompleted([]);
    setAssignments({});
    setBiweeklyAssignments({});
    setCustomTasks([]);
    clearCustomForm();
  }

  function toggleMonthlyTask(id: string) {
    setMonthlyCompleted((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }

  function assignMonthlyTask(taskId: string, day: Day | "") {
    const oldDay = monthlyAssignments[taskId];
    setMonthlyAssignments((current) => {
      const next = { ...current };
      if (day) next[taskId] = day;
      else delete next[taskId];
      return next;
    });
    if (oldDay) {
      const oldId = `${oldDay}-monthly-${taskId}`;
      setMonthlyCompleted((current) => {
        if (!current.includes(oldId)) return current;
        const remaining = current.filter((item) => item !== oldId);
        return day ? [...remaining, `${day}-monthly-${taskId}`] : remaining;
      });
    }
  }

  return (
    <div className={styles.planner}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>MY HOME ROUTINE</p>
          <h1>Jen&apos;s cleaning planner</h1>
        </div>
        <div className={styles.headerActions}>
          <p className={styles.progress} aria-live="polite">
            <strong>{completedCount}</strong> / {totalTasks} tasks done
          </p>
          <button type="button" className={styles.reset} onClick={resetWeek}>
            Reset week
          </button>
        </div>
      </header>

      <div className={styles.boardHeading}>
        <div>
          <h2>This week</h2>
          <p>
            Week {biweeklyWeek}. Aim for 2 flexible weekly/biweekly jobs each
            weekday; it’s a target, not a limit. Progress is saved on this
            device.
          </p>
        </div>
        <div className={styles.legend} aria-label="Task types">
          <span>
            <i className={styles.dailyDot} aria-hidden="true" /> Daily
          </span>
          <span>
            <i className={styles.weeklyDot} aria-hidden="true" /> Weekly
          </span>
          <span>
            <i className={styles.biweeklyDot} aria-hidden="true" /> Biweekly
          </span>
          <span>
            <i className={styles.setDayWeeklyDot} aria-hidden="true" /> Set-day
            weekly
          </span>
          <span>
            <i className={styles.monthlyDot} aria-hidden="true" /> Monthly
          </span>
          <span>
            <i className={styles.customDot} aria-hidden="true" /> Custom
          </span>
          <span>
            <i className={styles.importantDot} aria-hidden="true" /> Important
          </span>
        </div>
      </div>

      <section
        className={styles.customSection}
        aria-labelledby="custom-heading"
      >
        <div className={styles.customHeading}>
          <h2 id="custom-heading">Add a task for this week</h2>
          <p>
            Plan a one-off job. Custom tasks are removed when you reset the
            week.
          </p>
        </div>
        <form className={styles.customForm} onSubmit={saveCustomTask}>
          <label className={styles.nameField} htmlFor="custom-task-name">
            Task
            <input
              id="custom-task-name"
              value={customName}
              onChange={(event) => setCustomName(event.target.value)}
              placeholder="e.g. Tidy bedroom"
              required
              maxLength={120}
            />
          </label>
          <label htmlFor="custom-task-day">
            Day
            <select
              id="custom-task-day"
              value={customDay}
              onChange={(event) => setCustomDay(event.target.value as Day)}
            >
              {days.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
          </label>
          <label htmlFor="custom-task-priority">
            Importance
            <select
              id="custom-task-priority"
              value={important ? "important" : "normal"}
              onChange={(event) =>
                setImportant(event.target.value === "important")
              }
            >
              <option value="normal">Normal</option>
              <option value="important">Important (show at top)</option>
            </select>
          </label>
          <div className={styles.formActions}>
            <button type="submit">
              {editingId ? "Save changes" : "Add task"}
            </button>
            {editingId && (
              <button
                type="button"
                className={styles.cancelEdit}
                onClick={clearCustomForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section
        className={styles.notesSection}
        aria-labelledby="week-notes-heading"
      >
        <div className={styles.notesHeading}>
          <div>
            <h2 id="week-notes-heading">Notes for the week</h2>
            <p>
              Keep reminders here between weeks. Reset week won’t clear these
              notes.
            </p>
          </div>
          <button
            type="button"
            className={styles.clearNotes}
            onClick={() => {
              setWeekNotes([]);
              clearNoteForm();
            }}
            disabled={weekNotes.length === 0}
          >
            Clear all notes
          </button>
        </div>
        <form className={styles.noteForm} onSubmit={saveWeekNote}>
          <label htmlFor="week-note-text">
            Note
            <input
              id="week-note-text"
              value={noteText}
              onChange={(event) => setNoteText(event.target.value)}
              placeholder="e.g. Pick up cleaning supplies"
              required
              maxLength={300}
            />
          </label>
          <div className={styles.formActions}>
            <button type="submit">
              {editingNoteId ? "Save note" : "Add note"}
            </button>
            {editingNoteId && (
              <button
                type="button"
                className={styles.cancelEdit}
                onClick={clearNoteForm}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
        {weekNotes.length > 0 ? (
          <ul className={styles.notesList}>
            {weekNotes.map((note) => (
              <li className={styles.noteItem} key={note.id}>
                <span>{note.text}</span>
                <div className={styles.noteActions}>
                  <button
                    type="button"
                    onClick={() => editWeekNote(note)}
                    aria-label={`Edit note: ${note.text}`}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteWeekNote(note)}
                    aria-label={`Delete note: ${note.text}`}
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.emptyNotes}>No notes yet.</p>
        )}
      </section>

      <p className={styles.scrollHint}>Scroll across to see the whole week →</p>
      <div className={styles.boardScroll}>
        <div className={styles.board}>
          {days.map((day) => {
            const assignedWeeklyBucketTasks = weeklyBucketTasks.filter(
              (task) => assignments[task.id] === day,
            );
            const assignedBiweeklyTasks = activeBiweeklyTasks.filter(
              (task) => biweeklyAssignments[task.id] === day,
            );
            const isWeekday = day !== "Saturday" && day !== "Sunday";
            const flexibleTaskCount =
              assignedWeeklyBucketTasks.length + assignedBiweeklyTasks.length;
            const tasks = [
              ...dailyTasksForDay(day).map((task) => ({
                ...task,
                type: "daily" as const,
              })),
              ...weeklyTasks
                .filter((task) => task.day === day)
                .map((task) => ({
                  ...task,
                  type: "weekly" as const,
                  scheduleKind: "fixed" as const,
                })),
              ...assignedWeeklyBucketTasks.map((task) => ({
                ...task,
                id: `bucket-${task.id}`,
                type: "weekly" as const,
              })),
              ...assignedBiweeklyTasks.map((task) => ({
                ...task,
                id: `biweekly-${task.id}`,
                type: "biweekly" as const,
              })),
              ...monthlyBucketTasks
                .filter((task) => monthlyAssignments[task.id] === day)
                .map((task) => ({
                  ...task,
                  id: `monthly-${task.id}`,
                  type: "monthly" as const,
                })),
              ...customTasks
                .filter((task) => task.day === day)
                .map((task) => ({
                  ...task,
                  type: "custom" as const,
                })),
            ].sort(
              (a, b) =>
                Number(
                  isTaskCompleted(
                    `${day}-${a.id}`,
                    completed,
                    monthlyCompleted,
                  ),
                ) -
                  Number(
                    isTaskCompleted(
                      `${day}-${b.id}`,
                      completed,
                      monthlyCompleted,
                    ),
                  ) ||
                Number("important" in b && b.important) -
                  Number("important" in a && a.important),
            );

            return (
              <section
                className={`${styles.day} ${day === today ? styles.today : ""}`}
                key={day}
                aria-label={day}
                aria-current={day === today ? "date" : undefined}
              >
                <h3>{day}</h3>
                {day === today && <p className={styles.todayBadge}>Today</p>}
                {isWeekday && (
                  <p
                    className={`${styles.planningGoal} ${flexibleTaskCount >= WEEKDAY_FLEXIBLE_TASK_GOAL ? styles.goalReached : ""}`}
                  >
                    {flexibleTaskCount} / {WEEKDAY_FLEXIBLE_TASK_GOAL} flexible
                    jobs planned
                  </p>
                )}
                <div className={styles.tasks}>
                  {tasks.map((task) => {
                    const id = `${day}-${task.id}`;
                    const isMonthlyTask = task.type === "monthly";
                    const isSetDayWeekly =
                      task.type === "weekly" && "scheduleKind" in task;
                    const isCompleted = isTaskCompleted(
                      id,
                      completed,
                      monthlyCompleted,
                    );
                    return (
                      <div
                        key={id}
                        className={`${styles.task} ${styles[task.type]} ${isSetDayWeekly ? styles.setDayWeekly : ""} ${task.type === "custom" && task.important ? styles.important : ""} ${isCompleted ? styles.completed : ""}`}
                      >
                        <label className={styles.taskLabel}>
                          <input
                            type="checkbox"
                            checked={isCompleted}
                            onChange={() =>
                              isMonthlyTask
                                ? toggleMonthlyTask(id)
                                : toggleTask(id)
                            }
                            aria-label={`${task.name}, ${day}`}
                          />
                          <span className={styles.taskContent}>
                            <span className={styles.taskType}>
                              {task.type === "custom" && task.important
                                ? "Important · Custom"
                                : isSetDayWeekly
                                  ? "Weekly · set day"
                                  : task.type === "biweekly"
                                    ? `Biweekly · Week ${biweeklyWeek}`
                                    : task.type}
                            </span>
                            <span className={styles.taskName}>{task.name}</span>
                          </span>
                        </label>
                        {task.type === "custom" && (
                          <div className={styles.taskActions}>
                            <button
                              type="button"
                              onClick={() => editCustomTask(task)}
                              aria-label={`Edit ${task.name}, ${day}`}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteCustomTask(task)}
                              aria-label={`Delete ${task.name}, ${day}`}
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      <section
        className={styles.bucket}
        aria-labelledby="weekly-bucket-heading"
      >
        <div className={styles.bucketHeading}>
          <div>
            <h2 id="weekly-bucket-heading">Weekly jobs bucket</h2>
            <p>
              Choose a day for each job. Move it whenever you like, or send it
              back to the bucket.
            </p>
          </div>
          <span className={styles.bucketCount}>
            {weeklyBucketTasks.filter((task) => !assignments[task.id]).length}{" "}
            to plan
          </span>
        </div>
        <div className={styles.bucketGrid}>
          {weeklyBucketTasks.map((task) => (
            <div className={styles.bucketTask} key={task.id}>
              <label htmlFor={`assign-${task.id}`}>{task.name}</label>
              <select
                id={`assign-${task.id}`}
                value={assignments[task.id] ?? ""}
                onChange={(event) =>
                  assignTask(task.id, event.target.value as Day | "")
                }
              >
                <option value="">In the bucket</option>
                {days.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
        <p className={styles.bucketNote}>
          Resetting the week returns these jobs to the bucket.
        </p>
      </section>

      <section
        className={styles.bucket}
        aria-labelledby="biweekly-bucket-heading"
        aria-label="Biweekly jobs bucket"
      >
        <div className={styles.bucketHeading}>
          <div>
            <h2 id="biweekly-bucket-heading">
              Biweekly jobs · Week {biweeklyWeek}
            </h2>
            <p>Choose a day for each job in this rotation.</p>
          </div>
          <span className={styles.bucketCount}>
            {
              activeBiweeklyTasks.filter(
                (task) => !biweeklyAssignments[task.id],
              ).length
            }{" "}
            to plan
          </span>
        </div>
        <div className={styles.bucketGrid}>
          {activeBiweeklyTasks.map((task) => (
            <div className={styles.bucketTask} key={task.id}>
              <label htmlFor={`biweekly-assign-${task.id}`}>{task.name}</label>
              <select
                id={`biweekly-assign-${task.id}`}
                value={biweeklyAssignments[task.id] ?? ""}
                onChange={(event) =>
                  assignBiweeklyTask(task.id, event.target.value as Day | "")
                }
              >
                <option value="">In the bucket</option>
                {days.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
        <p className={styles.bucketNote}>
          Reset week switches to Week {biweeklyWeek === "A" ? "B" : "A"}.
        </p>
      </section>

      <section
        className={styles.bucket}
        aria-labelledby="monthly-bucket-heading"
        aria-label="Monthly jobs bucket"
      >
        <div className={styles.bucketHeading}>
          <div>
            <h2 id="monthly-bucket-heading">Monthly jobs bucket</h2>
            <p>
              Add these to a day when they’re due. They’ll stay put when you
              reset the week.
            </p>
          </div>
          <div className={styles.monthlyActions}>
            <span className={styles.monthlyCount}>
              {
                monthlyBucketTasks.filter(
                  (task) => !monthlyAssignments[task.id],
                ).length
              }{" "}
              to plan
            </span>
            <button
              type="button"
              className={styles.resetMonth}
              onClick={() => {
                setMonthlyCompleted([]);
                setMonthlyAssignments({});
              }}
            >
              Reset month
            </button>
          </div>
        </div>
        <div className={styles.bucketGrid}>
          {monthlyBucketTasks.map((task) => (
            <div
              className={`${styles.bucketTask} ${styles.monthlyBucketTask}`}
              key={task.id}
            >
              <label htmlFor={`monthly-assign-${task.id}`}>{task.name}</label>
              <select
                id={`monthly-assign-${task.id}`}
                value={monthlyAssignments[task.id] ?? ""}
                onChange={(event) =>
                  assignMonthlyTask(task.id, event.target.value as Day | "")
                }
              >
                <option value="">In the bucket</option>
                {days.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
        <p className={styles.bucketNote}>
          Reset month returns these jobs to the bucket and clears their ticks.
          Your weekly plan stays as it is.
        </p>
      </section>
    </div>
  );
}

function isTaskCompleted(
  id: string,
  completed: string[],
  monthlyCompleted: string[],
): boolean {
  return id.includes("-monthly-")
    ? monthlyCompleted.includes(id)
    : completed.includes(id);
}

export default CleaningPlanner;
