"use client";

import { Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Loading, Problem } from "@/components/Common";
import { useAuth } from "@/context/AuthContext";
import NotificationBell from "@/components/NotificationBell";
import "./dashboard.css";
import "./navigation.css";
import "./feed/feed.css";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, error, retry } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !error && !user) router.replace("/login");
  }, [loading, error, user, router]);

  // То санҷиши сессия саҳифа пинҳон аст. Дархостҳои он бо enabled идора мешаванд.
  return (
    <div className="shell">
      {error && <Problem error={error} retry={retry} />}
      {!user && !error && <Loading card />}
      {user && !error && (
        <Suspense fallback={<Loading />}>
          <Header user={user} notifications={<NotificationBell />} />
        </Suspense>
      )}
      <div className="workspace" hidden={!user || !!error}>
        <Suspense fallback={<Loading />}>{children}</Suspense>
      </div>
    </div>
  );
}
