import "@testing-library/jest-dom";
import { fireEvent, render, screen, within } from "@testing-library/react";
import FoodDiary from "./FoodDiary";

beforeEach(() => localStorage.clear());

function addFood(day: string, food: string, points: string) {
  const column = within(screen.getByRole("region", { name: day }));
  fireEvent.change(column.getByLabelText(`${day} food`), { target: { value: food } });
  fireEvent.change(column.getByLabelText(`${day} points`), { target: { value: points } });
  fireEvent.click(column.getByRole("button", { name: "Add" }));
}

function addActivity(day: string, activity: string, points: string) {
  const column = within(screen.getByRole("region", { name: day }));
  fireEvent.change(column.getByLabelText(`${day} activity`), { target: { value: activity } });
  fireEvent.change(column.getByLabelText(`${day} activity points`), { target: { value: points } });
  fireEvent.click(column.getByRole("button", { name: "Add activity" }));
}

test("activity points reduce only that day's net and earn a sticker at 22 or under", () => {
  render(<FoodDiary />);
  const monday = within(screen.getByRole("region", { name: "Monday" }));
  const tuesday = within(screen.getByRole("region", { name: "Tuesday" }));
  expect(screen.queryByText("Great day!")).not.toBeInTheDocument();

  addFood("Monday", "Lunch", "25");
  addFood("Tuesday", "Dinner", "23");
  expect(monday.getByText(/Net total/)).toHaveTextContent("Net total 25");
  expect(monday.queryByText("Great day!")).not.toBeInTheDocument();

  addActivity("Monday", "Walk", "3");
  expect(monday.getByText(/Activity earned/)).toHaveTextContent("Activity earned 3");
  expect(monday.getByText(/Net total/)).toHaveTextContent("Net total 22");
  expect(monday.getByLabelText("Monday: Great day, 22 points or under")).toBeInTheDocument();
  expect(tuesday.getByText(/Net total/)).toHaveTextContent("Net total 23");
  expect(tuesday.queryByText("Great day!")).not.toBeInTheDocument();
  expect(screen.getByText(/Weekly net total/)).toHaveTextContent("Weekly net total 45");
  expect(screen.getByText(/Daily average/)).toHaveTextContent("Daily average 22.5 (2 days logged)");

  fireEvent.click(monday.getByRole("button", { name: "Remove Walk activity from Monday" }));
  expect(monday.getByText(/Net total/)).toHaveTextContent("Net total 25");
  expect(monday.queryByText("Great day!")).not.toBeInTheDocument();
});

test("activity cannot make a day's net negative or earn a sticker without food", () => {
  render(<FoodDiary />);
  const monday = within(screen.getByRole("region", { name: "Monday" }));
  addActivity("Monday", "", "30");
  expect(monday.getByRole("button", { name: "Remove Activity activity from Monday" })).toBeInTheDocument();
  expect(monday.getByText(/Net total/)).toHaveTextContent("Net total 0");
  expect(monday.queryByText("Great day!")).not.toBeInTheDocument();

  addFood("Monday", "Snack", "2");
  expect(monday.getByText(/Net total/)).toHaveTextContent("Net total 0");
  expect(monday.getByText("Great day!")).toBeInTheDocument();
});

test("preserves existing food entries and persists activity until the week is reset", () => {
  localStorage.setItem("food-diary-entries", JSON.stringify({
    Monday: [{ id: "old", food: "Breakfast", points: 24 }],
  }));
  const { unmount } = render(<FoodDiary />);
  addActivity("Monday", "Cycle", "2.5");
  unmount();

  render(<FoodDiary />);
  const monday = within(screen.getByRole("region", { name: "Monday" }));
  expect(monday.getByText("Breakfast")).toBeInTheDocument();
  expect(monday.getByText("Cycle")).toBeInTheDocument();
  expect(monday.getByText(/Net total/)).toHaveTextContent("Net total 21.5");
  expect(monday.getByText("Great day!")).toBeInTheDocument();

  const confirm = jest.spyOn(window, "confirm").mockReturnValue(true);
  fireEvent.click(screen.getByRole("button", { name: "Reset week" }));
  expect(monday.queryByText("Breakfast")).not.toBeInTheDocument();
  expect(monday.queryByText("Cycle")).not.toBeInTheDocument();
  expect(monday.queryByText("Great day!")).not.toBeInTheDocument();
  expect(monday.getByText(/Net total/)).toHaveTextContent("Net total 0");
  confirm.mockRestore();
});