import { dailyTasks } from "./daily";
function DailyTasks() {
  return (
    <div>
      <h2>Daily Tasks</h2>
      <ul>
        {dailyTasks.map((task, index) => (
          <li key={index}>{task.task}</li>
        ))}
      </ul>
    </div>
  );
}
export default DailyTasks;
