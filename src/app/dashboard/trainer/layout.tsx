import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/server/auth";
import { APP_ROUTES } from "@/lib/constants";
import { DashboardShell } from "@/components/layout";

export default async function TrainerLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession();
  if (!session) redirect(APP_ROUTES.login);
  if (session.role !== "trainer") redirect(APP_ROUTES.unauthorized);

  return (
    <DashboardShell role="trainer" fullName={session.fullName}>
      {children}
    </DashboardShell>
  );
}
