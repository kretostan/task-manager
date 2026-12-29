import StatsField from "./StatsField";

const Stats = () => {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
      <StatsField label="Total Tasks" field="total" color="text-primary" />
      <StatsField label="Completed" field="completed" color="text-success" />
      <StatsField label="In Progress" field="inProgress" color="text-warning" />
      <StatsField
        label="Completion Rate"
        field="rate"
        color="text-indigo-300"
      />
    </div>
  );
};

export default Stats;
