import Link from "next/link";
import { ShieldAlert, ArrowRight } from "lucide-react";
import { getServerSession } from "@/lib/server/auth";
import { APP_ROUTES, ROLE_HOME_ROUTES, ROLE_LABELS } from "@/lib/constants";

export default async function UnauthorizedPage() {
  const session = await getServerSession();
  const targetHref = session ? ROLE_HOME_ROUTES[session.role] : APP_ROUTES.login;
  const targetLabel = session
    ? `بازگشت به پنل ${ROLE_LABELS[session.role]}`
    : "ورود به حساب کاربری";

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4" dir="rtl">
      <div className="card-gradient rounded-3xl p-8 sm:p-10 max-w-md w-full text-center space-y-5">
        <div className="w-16 h-16 rounded-2xl bg-danger/15 border border-danger/30 text-danger flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-black text-text-body">عدم دسترسی به این بخش</h1>
          <p className="text-sm text-text-subtle leading-relaxed">
            شما با نقش فعلی خود مجوز مشاهده این صفحه را ندارید. لطفاً به پنل اختصاصی خود بازگردید.
          </p>
        </div>
        <Link
          href={targetHref}
          className="inline-flex items-center justify-center gap-2 w-full py-3 rounded-2xl bg-primary text-text-inverse font-black text-sm hover:bg-primary-hover transition-all"
        >
          <ArrowRight className="w-4 h-4" />
          {targetLabel}
        </Link>
      </div>
    </div>
  );
}
