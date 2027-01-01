export const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export type Day = (typeof days)[number];

type Task = { id: string; name: string };

// Tasks without a schedule appear every day.
type DailyTask = Task & { schedule?: "everyday" | "weekday" | "weekend" };

export const dailyTasks: DailyTask[] = [
  { id: "table", name: "Table" },
  { id: "recycle", name: "Recycle" },
  { id: "empty-current-bin", name: "Empty current bin" },
  { id: "dinner-plan", name: "Dinner plan" },
  { id: "dishes-away", name: "Dishes + away" },
  { id: "clothes-away", name: "Clothes washes + away" },
  { id: "school-pickup", name: "School pickup", schedule: "weekday" },
  { id: "chlorine", name: "Chlorine", schedule: "weekday" },
  { id: "lunches", name: "Lunches", schedule: "weekday" },
  { id: "dog-walk-feed-bowls-teeth", name: "Dog walk feed bowls teeth" },
  { id: "surfaces", name: "Surfaces" },
  { id: "declutter", name: "Declutter" },
];

export function dailyTasksForDay(day: Day): DailyTask[] {
  const isWeekend = day === "Saturday" || day === "Sunday";
  return dailyTasks.filter(
    (task) =>
      !task.schedule ||
      task.schedule === "everyday" ||
      (task.schedule === "weekend" ? isWeekend : !isWeekend),
  );
}

export const weeklyTasks: (Task & { day: Day })[] = [
  { id: "my-wash-on", name: "My wash on", day: "Monday" },
  { id: "my-wash-out", name: "My wash out", day: "Monday" },
  { id: "bin-to-street", name: "Bin to street", day: "Monday" },
  { id: "n-homework", name: "N homework", day: "Monday" },
  { id: "n-school-dinner", name: "N school dinner", day: "Monday" },
  { id: "a-school-balance", name: "A school balance", day: "Monday" },
  { id: "n-pizza-2moro", name: "N pizza 2moro", day: "Monday" },
  { id: "bin-in", name: "Bin in", day: "Tuesday" },
  { id: "recycle-out", name: "Recycle out", day: "Tuesday" },
  { id: "uniform-wash", name: "Uniform wash", day: "Tuesday" },
  { id: "n-homework", name: "N homework", day: "Tuesday" },
  { id: "n-pizza-school", name: "N pizza school", day: "Tuesday" },
  { id: "recycle-in", name: "Recycle in", day: "Wednesday" },
  { id: "welly-book-bag", name: "Welly + book bag", day: "Wednesday" },
  { id: "n-homework-to-bag", name: "N homework + to bag", day: "Wednesday" },
  { id: "shop-app", name: "Shop app", day: "Wednesday" },
  { id: "uniform-wash", name: "Uniform wash", day: "Wednesday" },
  { id: "uniform-wash", name: "Uniform wash", day: "Thursday" },
  { id: "shop-app", name: "Shop app", day: "Thursday" },
  { id: "wash-work-clothes", name: "Wash work clothes", day: "Thursday" },
  { id: "wash-bath-stuff", name: "Wash bath stuff", day: "Thursday" },

  { id: "boys-wash-on", name: "Boys wash on", day: "Friday" },
  { id: "shop", name: "Shop", day: "Friday" },
  { id: "empty-fridge", name: "Empty fridge", day: "Friday" },
  { id: "nails", name: "Nails", day: "Saturday" },
  { id: "o-spare-clothes", name: "O spare clothes", day: "Saturday" },
  { id: "o-wash", name: "O wash", day: "Sunday" },
];

// Pick a day for each of these jobs when planning the week.
export const weeklyBucketTasks: Task[] = [
  { id: "dog-wash", name: "Dog wash" },
  { id: "sink", name: "Sink" },
  { id: "hob", name: "Hob" },
  {
    id: "change-cloths-towels",
    name: "Change table, dish cloth, tea towel, towels",
  },
  { id: "bathrooms-mop", name: "2 bathrooms + mop" },
  { id: "hoover-stairs", name: "Hoover stairs" },
  { id: "robot-kitchen-mop", name: "Robot kitchen + mop" },
  { id: "hoover-skirting", name: "Hoover skirting" },
];

export type BiweeklyWeek = "A" | "B";

export const biweeklyTasks: (Task & { week: BiweeklyWeek })[] = [
  { id: "living-room", name: "Living room", week: "A" },
  { id: "robot-middle-hall-mop", name: "Robot middle hall + mop", week: "A" },
  { id: "windowsills", name: "Windowsills", week: "A" },
  { id: "windows-inside", name: "Windows inside", week: "A" },
  { id: "cupboard-fronts", name: "Cupboard fronts", week: "A" },
  { id: "robot-upstairs-mop", name: "Robot upstairs + mop", week: "B" },
  { id: "windows-outside", name: "Windows outside", week: "B" },
  { id: "wash-outside-tiles", name: "Wash outside tiles", week: "B" },
  { id: "utility-declutter-kitchen", name: "Utility + declutter kitchen", week: "B" },
  { id: "bottom-floor-mop", name: "Bottom floor + mop", week: "B" },
];

export const monthlyBucketTasks: Task[] = [
  { id: "haircuts", name: "Haircuts" },
  { id: "bedclothes", name: "Bedclothes" },
  { id: "a-bedclothes", name: "A Bedclothes" },
  { id: "n-bedclothes", name: "N Bedclothes" },
  { id: "o-bedclothes", name: "O Bedclothes" },
  { id: "tumble-filter", name: "Tumble filter" },
];
