import {
  dehydrate,
  HydrationBoundary,
  QueryClient,
} from "@tanstack/react-query";
import { redirect } from "next/navigation";
import DashboardContent from "@/components/Dashboard/DashboardContent";
import Navigation from "@/components/Navigation/Navigation";
import UserNavigation from "@/components/Navigation/UserNavigation";
import {
  type DashboardSearch,
  parseDashboardParams,
} from "@/lib/dashboard-params";
import { getSession } from "@/lib/require-session";
import { getDashboard } from "@/lib/server/get-dashboard";
import { dashboardKeys } from "@/queries/dashboard";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<DashboardSearch>;
}) {
  const session = await getSession();
  if (!session) redirect("/auth/login");
  const result = parseDashboardParams(await searchParams);
  if ("redirectTo" in result) redirect(result.redirectTo);
  const { params } = result;
  const userId = session.user.id;
  const client = new QueryClient();
  const data = await client.fetchQuery({
    queryKey: dashboardKeys.view(userId, params),
    queryFn: () => getDashboard(userId, params),
  });
  if (data.page.fallbackHref) redirect(data.page.fallbackHref);
  return (
    <>
      <Navigation>
        <UserNavigation user={session.user} />
      </Navigation>
      <h1 className="sr-only">Dashboard</h1>
      <HydrationBoundary state={dehydrate(client)}>
        <DashboardContent key={userId} userId={userId} params={params} />
      </HydrationBoundary>
    </>
  );
}
