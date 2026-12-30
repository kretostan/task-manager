const examples = [
  {
    title: "Send project proposal",
    due: "Today, 14:00",
    priority: "High",
    color: "bg-warning-1/15 text-warning-1",
  },
  {
    title: "Plan the next sprint",
    due: "Tomorrow, 10:00",
    priority: "Medium",
    color: "bg-warning/15 text-warning",
  },
  {
    title: "Organize notes",
    due: "Completed",
    priority: "Low",
    color: "bg-success/15 text-success",
  },
];

export default function HeroCard() {
  return (
    <figure className="mx-auto w-full max-w-xl rounded-3xl border border-primary/25 bg-neutral p-4 shadow-2xl shadow-secondary/15 transition-transform motion-safe:hover:-translate-y-1 sm:p-7">
      <figcaption className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xl font-semibold">Tasks</span>
        <span className="text-sm text-text/70">Dashboard preview</span>
      </figcaption>
      <div className="mb-2 flex justify-between text-sm text-text">
        <span>Progress</span>
        <span className="text-primary">1 of 3 completed</span>
      </div>
      <div className="mb-6 h-1.5 rounded-full bg-background">
        <div className="h-full w-1/3 rounded-full bg-linear-to-r from-secondary to-primary" />
      </div>
      <ul className="flex flex-col gap-3">
        {examples.map(({ title, due, priority, color }) => (
          <li
            key={title}
            className="flex items-center justify-between gap-3 rounded-xl border border-secondary/25 bg-background p-4"
          >
            <div className="min-w-0 wrap-anywhere">
              <p className="font-semibold">{title}</p>
              <p
                className={`mt-1 text-sm ${due === "Completed" ? "text-success" : "text-text/70"}`}
              >
                {due}
              </p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs ${color}`}>
              {priority}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
