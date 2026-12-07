import { redirect } from "next/navigation";
import Stats from "@/components/Dashboard/Stats";
import { connectDB } from "@/lib/database";
import { requireSession } from "@/lib/require-session";
import { Task } from "@/models/task";
import { User } from "@/models/user";
import Tasks from "./Tasks";

const Overview = async () => {
  const { session } = await requireSession();
  if (!session) redirect("/auth/login");

  await connectDB();

  const user = await User.findById(session.user.id).exec();
  if (!user)
    return <p>Nie znaleziono konta. Wyloguj się i zaloguj ponownie.</p>;

  const documents = await Task.find({ user: user._id }).lean().exec();
  const completed = documents.filter(
    (task) => task.status === "completed",
  ).length;
  const total = documents.length;
  const stats = {
    total,
    completed,
    inProgress: total - completed,
    rate: total ? Math.round((completed / total) * 100) : 0,
  };
  const tasks = documents.map((task) => ({
    _id: task._id.toString(),
    title: task.title,
    description: task.description,
    priority: task.priority,
    status: task.status ?? "in-progress",
    dueDate: task.dueDate,
    dueTime: task.dueTime,
  }));

  return (
    <div className="flex flex-col gap-6">
      <Stats stats={stats} />
      <Tasks tasks={tasks} />
    </div>
  );
};

export default Overview;
