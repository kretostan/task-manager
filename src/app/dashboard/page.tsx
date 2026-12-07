import AddTask from "@/components/Dashboard/AddTask";
import Overview from "@/components/Dashboard/Overview";

const DashboardPage = async () => {
  return (
    <div className="relative flex flex-col gap-8 min-h-screen max-w-[1200px] w-full">
      <Overview />
      <AddTask />
    </div>
  );
};

export default DashboardPage;
