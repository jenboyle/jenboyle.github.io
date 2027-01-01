import "@testing-library/jest-dom";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import {
  dailyTasks,
  dailyTasksForDay,
  biweeklyTasks,
  monthlyBucketTasks,
  weeklyTasks,
  weeklyBucketTasks,
} from "../components/cleanandtidy/plannerTasks";
import CleaningPlanner from "./CleaningPlanner";
import styles from "./CleaningPlanner.module.css";

const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;
const baseScheduledCount =
  days.reduce((count, day) => count + dailyTasksForDay(day).length, 0) +
  weeklyTasks.length;

beforeEach(() => localStorage.clear());

test("highlights today and updates at midnight and on returning to the page", () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2026, 11, 27, 23, 59, 59));
  try {
    const { unmount } = render(<CleaningPlanner />);
    const sunday = screen.getByRole("region", { name: "Sunday" });
    const monday = screen.getByRole("region", { name: "Monday" });
    expect(sunday).toHaveClass("today");
    expect(sunday).toHaveAttribute("aria-current", "date");
    expect(within(sunday).getByText("Today")).toBeInTheDocument();
    expect(monday).not.toHaveClass("today");

    act(() => jest.advanceTimersByTime(2000));
    expect(sunday).not.toHaveClass("today");
    expect(monday).toHaveClass("today");
    expect(monday).toHaveAttribute("aria-current", "date");
    expect(screen.getAllByText("Today")).toHaveLength(1);

    jest.setSystemTime(new Date(2026, 11, 30, 12));
    fireEvent.focus(window);
    expect(monday).not.toHaveClass("today");
    expect(screen.getByRole("region", { name: "Wednesday" })).toHaveClass(
      "today",
    );
    unmount();
  } finally {
    jest.useRealTimers();
  }
});

test("schedules lunches on weekdays only and ignores old weekend completions", () => {
  localStorage.setItem(
    "cleaning-planner-completed",
    JSON.stringify(["Monday-lunches", "Saturday-lunches", "Sunday-lunches"]),
  );
  render(<CleaningPlanner />);

  for (const day of days.slice(0, 5)) {
    expect(
      screen.getByRole("checkbox", { name: `Lunches, ${day}` }),
    ).toBeInTheDocument();
  }
  for (const day of days.slice(5)) {
    expect(
      screen.queryByRole("checkbox", { name: `Lunches, ${day}` }),
    ).not.toBeInTheDocument();
  }
  expect(
    screen.getByRole("checkbox", { name: "Lunches, Monday" }),
  ).toBeChecked();
  expect(screen.getByText(/tasks done/)).toHaveTextContent(
    `1 / ${baseScheduledCount} tasks done`,
  );
});

test("supports weekend-only daily tasks", () => {
  dailyTasks.push({
    id: "weekend-test",
    name: "Weekend test",
    schedule: "weekend",
  });
  try {
    expect(
      dailyTasksForDay("Friday").some((task) => task.id === "weekend-test"),
    ).toBe(false);
    expect(
      dailyTasksForDay("Saturday").some((task) => task.id === "weekend-test"),
    ).toBe(true);
    expect(
      dailyTasksForDay("Sunday").some((task) => task.id === "weekend-test"),
    ).toBe(true);
  } finally {
    dailyTasks.pop();
  }
});

test("assigns bucket jobs, preserves progress when moved, and resets the bucket", () => {
  const { unmount } = render(<CleaningPlanner />);
  const bucket = () =>
    within(screen.getByRole("region", { name: "Weekly jobs bucket" }));
  expect(bucket().getAllByRole("combobox")).toHaveLength(
    weeklyBucketTasks.length,
  );
  expect(
    bucket().getByText(`${weeklyBucketTasks.length} to plan`),
  ).toBeInTheDocument();

  fireEvent.change(bucket().getByRole("combobox", { name: "Sink" }), {
    target: { value: "Monday" },
  });
  fireEvent.change(bucket().getByRole("combobox", { name: "Hob" }), {
    target: { value: "Monday" },
  });
  expect(bucket().getByText("6 to plan")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: "Sink, Monday" }));
  expect(screen.getByText(/tasks done/)).toHaveTextContent(
    `1 / ${baseScheduledCount + 2} tasks done`,
  );

  unmount();
  render(<CleaningPlanner />);
  expect(bucket().getByRole("combobox", { name: "Sink" })).toHaveValue(
    "Monday",
  );
  expect(screen.getByRole("checkbox", { name: "Sink, Monday" })).toBeChecked();
  fireEvent.change(bucket().getByRole("combobox", { name: "Sink" }), {
    target: { value: "Tuesday" },
  });
  expect(
    screen.queryByRole("checkbox", { name: "Sink, Monday" }),
  ).not.toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: "Sink, Tuesday" })).toBeChecked();
  expect(screen.getByText(/tasks done/)).toHaveTextContent(
    `1 / ${baseScheduledCount + 2} tasks done`,
  );

  fireEvent.change(bucket().getByRole("combobox", { name: "Sink" }), {
    target: { value: "" },
  });
  expect(
    screen.queryByRole("checkbox", { name: "Sink, Tuesday" }),
  ).not.toBeInTheDocument();
  expect(screen.getByText(/tasks done/)).toHaveTextContent(
    `0 / ${baseScheduledCount + 1} tasks done`,
  );
  fireEvent.change(bucket().getByRole("combobox", { name: "Sink" }), {
    target: { value: "Tuesday" },
  });
  expect(
    screen.getByRole("checkbox", { name: "Sink, Tuesday" }),
  ).not.toBeChecked();

  fireEvent.click(screen.getByRole("button", { name: "Reset week" }));
  expect(
    bucket().getByText(`${weeklyBucketTasks.length} to plan`),
  ).toBeInTheDocument();
  expect(bucket().getByRole("combobox", { name: "Hob" })).toHaveValue("");
  expect(
    screen.queryByRole("checkbox", { name: "Hob, Monday" }),
  ).not.toBeInTheDocument();
  expect(
    JSON.parse(
      localStorage.getItem("cleaning-planner-weekly-assignments") ?? "null",
    ),
  ).toEqual({});
});

test("plans dog wash on a flexible day and preserves progress when moved", () => {
  render(<CleaningPlanner />);
  const bucket = within(
    screen.getByRole("region", { name: "Weekly jobs bucket" }),
  );

  expect(bucket.getByRole("combobox", { name: "Dog wash" })).toHaveValue("");
  expect(
    screen.queryByRole("checkbox", { name: "Dog wash, Tuesday" }),
  ).not.toBeInTheDocument();
  fireEvent.change(bucket.getByRole("combobox", { name: "Dog wash" }), {
    target: { value: "Friday" },
  });
  fireEvent.click(screen.getByRole("checkbox", { name: "Dog wash, Friday" }));
  expect(screen.getByText(/tasks done/)).toHaveTextContent(
    `1 / ${baseScheduledCount + 1} tasks done`,
  );

  fireEvent.change(bucket.getByRole("combobox", { name: "Dog wash" }), {
    target: { value: "Wednesday" },
  });
  expect(
    screen.queryByRole("checkbox", { name: "Dog wash, Friday" }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole("checkbox", { name: "Dog wash, Wednesday" }),
  ).toBeChecked();
});

test("ignores invalid saved bucket assignments", () => {
  localStorage.setItem(
    "cleaning-planner-weekly-assignments",
    JSON.stringify({ sink: "Funday", unknown: "Monday" }),
  );
  render(<CleaningPlanner />);
  expect(screen.getByRole("combobox", { name: "Sink" })).toHaveValue("");
  expect(
    screen.getByText(`${weeklyBucketTasks.length} to plan`),
  ).toBeInTheDocument();
});

test("shows a two-flexible-job goal on weekdays only", () => {
  render(<CleaningPlanner />);
  const monday = within(screen.getByRole("region", { name: "Monday" }));
  const weeklyBucket = within(
    screen.getByRole("region", { name: "Weekly jobs bucket" }),
  );
  const biweeklyBucket = within(
    screen.getByRole("region", { name: /Biweekly jobs · Week/ }),
  );

  expect(monday.getByText("0 / 2 flexible jobs planned")).toBeInTheDocument();
  expect(
    within(screen.getByRole("region", { name: "Saturday" })).queryByText(
      /flexible jobs planned/,
    ),
  ).not.toBeInTheDocument();

  fireEvent.change(weeklyBucket.getByRole("combobox", { name: "Sink" }), {
    target: { value: "Monday" },
  });
  fireEvent.change(
    biweeklyBucket.getByRole("combobox", { name: "Living room" }),
    { target: { value: "Monday" } },
  );
  expect(monday.getByText("2 / 2 flexible jobs planned")).toHaveClass(
    styles.goalReached,
  );

  fireEvent.change(weeklyBucket.getByRole("combobox", { name: "Hob" }), {
    target: { value: "Monday" },
  });
  expect(monday.getByText("3 / 2 flexible jobs planned")).toHaveClass(
    styles.goalReached,
  );
});

test("alternates biweekly chores without carrying unfinished jobs", () => {
  const { unmount } = render(<CleaningPlanner />);
  const biweeklyBucket = () =>
    within(screen.getByRole("region", { name: /Biweekly jobs · Week/ }));
  expect(biweeklyTasks).toHaveLength(10);
  expect(
    biweeklyBucket().getByRole("combobox", { name: "Living room" }),
  ).toHaveValue("");
  expect(
    biweeklyBucket().getByRole("combobox", { name: "Cupboard fronts" }),
  ).toBeInTheDocument();
  expect(
    biweeklyBucket().queryByRole("combobox", { name: "Robot upstairs + mop" }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole("checkbox", { name: "Declutter, Monday" }),
  ).toBeInTheDocument();

  fireEvent.change(
    biweeklyBucket().getByRole("combobox", { name: "Living room" }),
    {
      target: { value: "Monday" },
    },
  );
  fireEvent.click(screen.getByRole("button", { name: "Reset week" }));

  expect(screen.getByText(/Week B\. Aim for 2 flexible/)).toBeInTheDocument();
  expect(
    biweeklyBucket().queryByRole("combobox", { name: "Living room" }),
  ).not.toBeInTheDocument();
  expect(
    biweeklyBucket().getByRole("combobox", { name: "Robot upstairs + mop" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("checkbox", { name: "Living room, Monday" }),
  ).not.toBeInTheDocument();
  expect(localStorage.getItem("cleaning-planner-biweekly-week")).toBe("B");

  unmount();
  render(<CleaningPlanner />);
  expect(screen.getByText(/Week B\./)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Reset week" }));

  expect(screen.getByText(/Week A\./)).toBeInTheDocument();
  expect(
    biweeklyBucket().getByRole("combobox", { name: "Living room" }),
  ).toBeInTheDocument();
  expect(localStorage.getItem("cleaning-planner-biweekly-week")).toBe("A");
});

test("monthly jobs have an independent bucket and monthly reset", () => {
  render(<CleaningPlanner />);
  const monthlyBucket = within(
    screen.getByRole("region", { name: "Monthly jobs bucket" }),
  );
  expect(monthlyBucket.getAllByRole("combobox")).toHaveLength(
    monthlyBucketTasks.length,
  );
  expect(
    monthlyBucket.getByText(`${monthlyBucketTasks.length} to plan`),
  ).toBeInTheDocument();

  fireEvent.change(monthlyBucket.getByRole("combobox", { name: "Haircuts" }), {
    target: { value: "Monday" },
  });
  fireEvent.click(screen.getByRole("checkbox", { name: "Haircuts, Monday" }));
  fireEvent.change(
    monthlyBucket.getByRole("combobox", { name: "Bedclothes" }),
    { target: { value: "Friday" } },
  );
  fireEvent.change(screen.getByRole("combobox", { name: "Sink" }), {
    target: { value: "Tuesday" },
  });
  fireEvent.click(screen.getByRole("checkbox", { name: "Sink, Tuesday" }));

  fireEvent.click(screen.getByRole("button", { name: "Reset week" }));
  expect(screen.getByText(/tasks done/)).toHaveTextContent(
    `1 / ${baseScheduledCount + 2} tasks done`,
  );
  expect(monthlyBucket.getByRole("combobox", { name: "Haircuts" })).toHaveValue(
    "Monday",
  );
  expect(
    screen.getByRole("checkbox", { name: "Haircuts, Monday" }),
  ).toBeChecked();
  expect(
    monthlyBucket.getByRole("combobox", { name: "Bedclothes" }),
  ).toHaveValue("Friday");
  expect(
    screen.queryByRole("checkbox", { name: "Sink, Tuesday" }),
  ).not.toBeInTheDocument();
  expect(
    localStorage.getItem("cleaning-planner-monthly-assignments"),
  ).toContain("Monday");
  expect(localStorage.getItem("cleaning-planner-monthly-completed")).toContain(
    "haircuts",
  );

  fireEvent.click(screen.getByRole("button", { name: "Reset month" }));
  expect(monthlyBucket.getByRole("combobox", { name: "Haircuts" })).toHaveValue(
    "",
  );
  expect(
    monthlyBucket.getByRole("combobox", { name: "Bedclothes" }),
  ).toHaveValue("");
  expect(
    screen.queryByRole("checkbox", { name: "Haircuts, Monday" }),
  ).not.toBeInTheDocument();
  expect(
    JSON.parse(
      localStorage.getItem("cleaning-planner-monthly-assignments") ?? "null",
    ),
  ).toEqual({});
  expect(
    JSON.parse(
      localStorage.getItem("cleaning-planner-monthly-completed") ?? "null",
    ),
  ).toEqual([]);
});

test("shows daily tasks on every day and weekly tasks on their scheduled days", () => {
  render(<CleaningPlanner />);

  expect(
    screen
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.textContent),
  ).toEqual(days);
  for (const day of days) {
    const column = within(screen.getByRole("region", { name: day }));
    for (const task of ["Table", "Recycle", "Empty current bin"]) {
      expect(
        column.getByRole("checkbox", { name: `${task}, ${day}` }),
      ).not.toBeChecked();
    }
  }

  for (const [task, day] of [
    ["My wash on", "Monday"],
    ["Bin to street", "Monday"],
    ["Bin in", "Tuesday"],
    ["Recycle out", "Tuesday"],
    ["Recycle in", "Wednesday"],
    ["Boys wash on", "Friday"],
  ]) {
    expect(
      within(screen.getByRole("region", { name: day })).getByRole("checkbox", {
        name: `${task}, ${day}`,
      }),
    ).toBeInTheDocument();
  }
  expect(screen.getAllByRole("checkbox")).toHaveLength(baseScheduledCount);
});

test("visually distinguishes fixed-day weekly tasks from flexible weekly jobs", () => {
  render(<CleaningPlanner />);

  const fixedDayTask = screen.getByRole("checkbox", {
    name: "My wash on, Monday",
  });
  const fixedDayCard = fixedDayTask.closest(`.${styles.task}`);
  expect(fixedDayCard).toHaveClass(styles.setDayWeekly);
  expect(
    within(fixedDayCard as HTMLElement).getByText("Weekly · set day"),
  ).toBeInTheDocument();

  fireEvent.change(screen.getByRole("combobox", { name: "Sink" }), {
    target: { value: "Monday" },
  });
  const flexibleTask = screen.getByRole("checkbox", { name: "Sink, Monday" });
  const flexibleCard = flexibleTask.closest(`.${styles.task}`);
  expect(flexibleCard).toHaveClass(styles.weekly);
  expect(flexibleCard).not.toHaveClass(styles.setDayWeekly);
});

test("tracks each day independently, saves progress, and resets the week", () => {
  const { unmount } = render(<CleaningPlanner />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Table, Monday" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Bin in, Tuesday" }));
  expect(
    screen.getByRole("checkbox", { name: "Table, Tuesday" }),
  ).not.toBeChecked();
  expect(screen.getByText(/tasks done/)).toHaveTextContent(
    `2 / ${baseScheduledCount} tasks done`,
  );

  unmount();
  render(<CleaningPlanner />);
  expect(screen.getByRole("checkbox", { name: "Table, Monday" })).toBeChecked();
  expect(
    screen.getByRole("checkbox", { name: "Bin in, Tuesday" }),
  ).toBeChecked();
  fireEvent.click(screen.getByRole("checkbox", { name: "Table, Monday" }));
  expect(
    screen.getByRole("checkbox", { name: "Table, Monday" }),
  ).not.toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Reset week" }));
  expect(
    screen
      .getAllByRole("checkbox")
      .every((checkbox) => !(checkbox as HTMLInputElement).checked),
  ).toBe(true);
  expect(
    JSON.parse(localStorage.getItem("cleaning-planner-completed") ?? "null"),
  ).toEqual([]);
});

test("starts with an empty week if saved data is invalid", () => {
  localStorage.setItem("cleaning-planner-completed", "not json");
  render(<CleaningPlanner />);
  expect(
    screen
      .getAllByRole("checkbox")
      .every((checkbox) => !(checkbox as HTMLInputElement).checked),
  ).toBe(true);
});

test("keeps independent week notes through reset and supports editing and deleting each note", () => {
  const { unmount } = render(<CleaningPlanner />);

  fireEvent.change(screen.getByLabelText("Note"), {
    target: { value: "Buy cleaning supplies" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Add note" }));
  fireEvent.change(screen.getByLabelText("Note"), {
    target: { value: "Ask about the carpet" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Add note" }));

  fireEvent.click(
    screen.getByRole("button", { name: "Edit note: Buy cleaning supplies" }),
  );
  fireEvent.change(screen.getByLabelText("Note"), {
    target: { value: "Buy eco-friendly cleaning supplies" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save note" }));
  expect(
    screen.getByText("Buy eco-friendly cleaning supplies"),
  ).toBeInTheDocument();
  expect(screen.getByText("Ask about the carpet")).toBeInTheDocument();

  fireEvent.click(
    screen.getByRole("button", { name: "Delete note: Ask about the carpet" }),
  );
  expect(screen.queryByText("Ask about the carpet")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("checkbox", { name: "Table, Monday" }));
  fireEvent.click(screen.getByRole("button", { name: "Reset week" }));
  expect(
    screen.getByText("Buy eco-friendly cleaning supplies"),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("checkbox", { name: "Table, Monday" }),
  ).not.toBeChecked();
  expect(
    JSON.parse(localStorage.getItem("cleaning-planner-week-notes") ?? "[]"),
  ).toEqual([
    expect.objectContaining({ text: "Buy eco-friendly cleaning supplies" }),
  ]);

  unmount();
  render(<CleaningPlanner />);
  expect(
    screen.getByText("Buy eco-friendly cleaning supplies"),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Clear all notes" }));
  expect(screen.getByText("No notes yet.")).toBeInTheDocument();
  expect(
    JSON.parse(localStorage.getItem("cleaning-planner-week-notes") ?? "null"),
  ).toEqual([]);
});

test("moves completed tasks to the bottom of their day and restores their order", () => {
  const { unmount } = render(<CleaningPlanner />);
  const mondayNames = () =>
    within(screen.getByRole("region", { name: "Monday" }))
      .getAllByRole("checkbox")
      .map((checkbox) => checkbox.getAttribute("aria-label"));
  const originalOrder = mondayNames();

  fireEvent.click(screen.getByRole("checkbox", { name: "Table, Monday" }));
  expect(mondayNames()).toEqual([...originalOrder.slice(1), originalOrder[0]]);
  fireEvent.click(
    screen.getByRole("checkbox", { name: "Empty current bin, Monday" }),
  );
  expect(mondayNames()).toEqual([
    originalOrder[1],
    ...originalOrder.slice(3),
    originalOrder[0],
    originalOrder[2],
  ]);

  unmount();
  render(<CleaningPlanner />);
  expect(mondayNames().slice(-2)).toEqual([originalOrder[0], originalOrder[2]]);
  fireEvent.click(screen.getByRole("checkbox", { name: "Table, Monday" }));
  expect(mondayNames()[0]).toBe(originalOrder[0]);
  fireEvent.click(screen.getByRole("button", { name: "Reset week" }));
  expect(mondayNames()).toEqual(originalOrder);
});

test("plans one-off tasks and important shifts, and saves their progress", () => {
  const { unmount } = render(<CleaningPlanner />);
  const addTask = (name: string, day: string, priority = "normal") => {
    fireEvent.change(screen.getByLabelText("Task"), {
      target: { value: name },
    });
    fireEvent.change(screen.getByLabelText("Day"), { target: { value: day } });
    fireEvent.change(screen.getByLabelText("Importance"), {
      target: { value: priority },
    });
  };

  addTask("Cook turkey", "Friday");
  fireEvent.click(screen.getByRole("button", { name: "Add task" }));
  expect(
    screen.queryByLabelText("Start time (optional)"),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByLabelText("End time (optional)"),
  ).not.toBeInTheDocument();
  addTask("Work 1–6", "Sunday", "important");
  fireEvent.click(screen.getByRole("button", { name: "Add task" }));
  addTask("Get ready for work", "Sunday", "important");
  fireEvent.click(screen.getByRole("button", { name: "Add task" }));

  const sunday = () => within(screen.getByRole("region", { name: "Sunday" }));
  expect(
    sunday()
      .getAllByRole("checkbox")
      .slice(0, 3)
      .map((box) => box.getAttribute("aria-label")),
  ).toEqual([
    "Work 1–6, Sunday",
    "Get ready for work, Sunday",
    "Table, Sunday",
  ]);
  expect(
    sunday()
      .getByRole("checkbox", { name: "Work 1–6, Sunday" })
      .closest(".task"),
  ).toHaveClass("important");
  expect(
    screen
      .getByRole("checkbox", { name: "Cook turkey, Friday" })
      .closest(".task"),
  ).not.toHaveClass("important");
  expect(
    screen.getByRole("checkbox", { name: "Cook turkey, Friday" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("checkbox", { name: "Cook turkey, Sunday" }),
  ).not.toBeInTheDocument();
  fireEvent.click(sunday().getByRole("checkbox", { name: "Work 1–6, Sunday" }));
  expect(sunday().getAllByRole("checkbox").slice(-1)[0]).toHaveAccessibleName(
    "Work 1–6, Sunday",
  );
  expect(screen.getByText(/tasks done/)).toHaveTextContent(
    `1 / ${baseScheduledCount + 3} tasks done`,
  );

  unmount();
  render(<CleaningPlanner />);
  expect(
    screen.getByRole("checkbox", { name: "Work 1–6, Sunday" }),
  ).toBeChecked();
  expect(
    screen.getByRole("checkbox", { name: "Cook turkey, Friday" }),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Reset week" }));
  expect(
    screen.queryByRole("checkbox", { name: "Work 1–6, Sunday" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("checkbox", { name: "Cook turkey, Friday" }),
  ).not.toBeInTheDocument();
  expect(
    JSON.parse(localStorage.getItem("cleaning-planner-custom-tasks") ?? "null"),
  ).toEqual([]);
});

test("edits and moves custom tasks without losing completion, then deletes them", () => {
  render(<CleaningPlanner />);
  fireEvent.change(screen.getByLabelText("Task"), {
    target: { value: "Work" },
  });
  fireEvent.change(screen.getByLabelText("Day"), {
    target: { value: "Monday" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Add task" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Work, Monday" }));
  fireEvent.click(screen.getByRole("button", { name: "Edit Work, Monday" }));
  fireEvent.change(screen.getByLabelText("Task"), {
    target: { value: "Evening work 6–9" },
  });
  fireEvent.change(screen.getByLabelText("Day"), {
    target: { value: "Wednesday" },
  });
  fireEvent.change(screen.getByLabelText("Importance"), {
    target: { value: "important" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
  expect(
    screen.queryByRole("checkbox", { name: "Work, Monday" }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole("checkbox", { name: "Evening work 6–9, Wednesday" }),
  ).toBeChecked();
  expect(screen.getByText(/tasks done/)).toHaveTextContent(
    `1 / ${baseScheduledCount + 1} tasks done`,
  );

  fireEvent.click(
    screen.getByRole("button", { name: "Edit Evening work 6–9, Wednesday" }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  expect(screen.getByLabelText("Task")).toHaveValue("");
  fireEvent.click(
    screen.getByRole("button", { name: "Delete Evening work 6–9, Wednesday" }),
  );
  expect(
    screen.queryByRole("checkbox", { name: "Evening work 6–9, Wednesday" }),
  ).not.toBeInTheDocument();
  expect(screen.getByText(/tasks done/)).toHaveTextContent(
    `0 / ${baseScheduledCount} tasks done`,
  );
});

test("ignores invalid saved custom tasks and keeps valid entries", () => {
  localStorage.setItem(
    "cleaning-planner-custom-tasks",
    JSON.stringify([
      {
        id: "custom-good",
        name: "Work",
        day: "Sunday",
        important: true,
        startTime: "13:00",
        endTime: "18:00",
      },
      {
        id: "custom-good",
        name: "Duplicate",
        day: "Sunday",
        important: true,
        startTime: "",
        endTime: "",
      },
      {
        id: "custom-bad",
        name: "Bad day",
        day: "Funday",
        important: false,
        startTime: "",
        endTime: "",
      },
      {
        id: "custom-badpriority",
        name: "Bad priority",
        day: "Monday",
        important: "yes",
      },
      null,
    ]),
  );
  render(<CleaningPlanner />);
  expect(
    screen.getByRole("checkbox", { name: "Work (13:00–18:00), Sunday" }),
  ).toBeInTheDocument();
  expect(
    screen.queryByRole("checkbox", { name: "Duplicate, Sunday" }),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByRole("checkbox", { name: "Bad priority, Monday" }),
  ).not.toBeInTheDocument();
  expect(
    JSON.parse(localStorage.getItem("cleaning-planner-custom-tasks") ?? "null"),
  ).toHaveLength(1);
});

test("migrates saved times into task names without losing completion or duplicating times", () => {
  localStorage.setItem(
    "cleaning-planner-custom-tasks",
    JSON.stringify([
      {
        id: "custom-shift",
        name: "Work",
        day: "Sunday",
        important: true,
        startTime: "13:00",
        endTime: "18:00",
      },
      {
        id: "custom-ready",
        name: "Get ready",
        day: "Sunday",
        important: false,
        startTime: "12:00",
        endTime: "",
      },
      {
        id: "custom-shop",
        name: "Shop",
        day: "Friday",
        important: false,
        startTime: "",
        endTime: "16:00",
      },
    ]),
  );
  localStorage.setItem(
    "cleaning-planner-completed",
    JSON.stringify(["Sunday-custom-shift"]),
  );
  const { unmount } = render(<CleaningPlanner />);
  expect(
    screen.getByRole("checkbox", { name: "Work (13:00–18:00), Sunday" }),
  ).toBeChecked();
  expect(
    screen.getByRole("checkbox", { name: "Get ready (from 12:00), Sunday" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("checkbox", { name: "Shop (until 16:00), Friday" }),
  ).toBeInTheDocument();
  expect(
    JSON.parse(
      localStorage.getItem("cleaning-planner-custom-tasks") ?? "[]",
    )[0],
  ).toEqual({
    id: "custom-shift",
    name: "Work (13:00–18:00)",
    day: "Sunday",
    important: true,
  });
  unmount();
  render(<CleaningPlanner />);
  expect(
    screen.getByRole("checkbox", { name: "Work (13:00–18:00), Sunday" }),
  ).toBeChecked();
});
