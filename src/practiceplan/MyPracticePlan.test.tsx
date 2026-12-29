import "@testing-library/jest-dom";
import { fireEvent, render, screen, within } from "@testing-library/react";
import MyPracticePlan from "./MyPracticePlan";

beforeEach(() => localStorage.clear());

test("adds ideas to multiple days and saves completion and custom ideas", () => {
  const { unmount } = render(<MyPracticePlan />);
  fireEvent.change(screen.getByLabelText("Add your own idea"), {
    target: { value: "Play a favourite song!" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Add idea" }));
  const select = screen.getByRole("combobox", {
    name: "Add Play a favourite song! to a day",
  });
  fireEvent.change(select, { target: { value: "Monday" } });
  fireEvent.change(select, { target: { value: "Sunday" } });
  fireEvent.change(select, { target: { value: "Monday" } });
  const monday = within(screen.getByRole("region", { name: "Monday" }));
  expect(monday.getAllByRole("checkbox")).toHaveLength(1);
  fireEvent.click(
    monday.getByRole("checkbox", { name: "Play a favourite song!" }),
  );
  expect(screen.getByText(/practices done/)).toHaveTextContent("1 / 2");
  unmount();
  render(<MyPracticePlan />);
  expect(
    within(screen.getByRole("region", { name: "Monday" })).getByRole(
      "checkbox",
    ),
  ).toBeChecked();
  expect(
    within(screen.getByRole("region", { name: "Sunday" })).getByRole(
      "checkbox",
    ),
  ).not.toBeChecked();
  expect(
    screen.getByRole("combobox", {
      name: "Add Play a favourite song! to a day",
    }),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Reset week" }));
  expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  expect(
    screen.getByRole("combobox", {
      name: "Add Play a favourite song! to a day",
    }),
  ).toBeInTheDocument();
});

test("drags an idea onto a day and can remove it", () => {
  render(<MyPracticePlan />);
  const idea = screen.getByText("Bass Chords").closest("li")!;
  const data: Record<string, string> = {};
  const dataTransfer = {
    setData: (type: string, value: string) => {
      data[type] = value;
    },
    getData: (type: string) => data[type],
    effectAllowed: "",
    dropEffect: "",
  };
  fireEvent.dragStart(idea, { dataTransfer });
  const tuesday = screen.getByRole("region", { name: "Tuesday" });
  fireEvent.dragOver(tuesday, { dataTransfer });
  fireEvent.drop(tuesday, { dataTransfer });
  expect(
    within(tuesday).getByRole("checkbox", { name: "Bass Chords" }),
  ).toBeInTheDocument();
  fireEvent.click(
    within(tuesday).getByRole("button", {
      name: "Remove Bass Chords from Tuesday",
    }),
  );
  expect(within(tuesday).queryByRole("checkbox")).not.toBeInTheDocument();
  expect(
    screen.getByRole("combobox", { name: "Add Bass Chords to a day" }),
  ).toBeInTheDocument();
});

test("migrates the original saved practice goals without losing them", () => {
  localStorage.setItem(
    "practice",
    JSON.stringify(JSON.stringify(["Old goal", "Another goal"])),
  );
  const { unmount } = render(<MyPracticePlan />);
  expect(
    screen.getByRole("combobox", { name: "Add Old goal to a day" }),
  ).toBeInTheDocument();
  fireEvent.click(
    screen.getByRole("button", { name: "Remove Old goal from ideas" }),
  );
  unmount();
  render(<MyPracticePlan />);
  expect(
    screen.queryByRole("combobox", { name: "Add Old goal to a day" }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole("combobox", { name: "Add Another goal to a day" }),
  ).toBeInTheDocument();
});

test("ignores malformed saved data", () => {
  localStorage.setItem("practice-planner-week", "not json");
  localStorage.setItem("practice-planner-custom-ideas", "not json");
  render(<MyPracticePlan />);
  expect(screen.getByRole("region", { name: "Monday" })).toBeInTheDocument();
  expect(
    screen.getByRole("combobox", { name: "Add Bass Chords to a day" }),
  ).toBeInTheDocument();
});
