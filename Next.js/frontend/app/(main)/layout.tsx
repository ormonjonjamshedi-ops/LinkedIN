"use client";

import { Suspense, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Loading, Problem } from "@/components/Common";
import { useAuth } from "@/context/AuthContext";
import NotificationBell from "@/components/NotificationBell";
import "./dashboard.css";
import "./navigation.css";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const { user, loading, error, retry } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !error && !user) router.replace("/login");
  }, [loading, error, user, router]);

  if (error) return <Problem error={error} retry={retry} />;
  if (!user) return <Loading />;

  return (
    <div className="shell">
      <Suspense fallback={<Loading />}>
        <Header user={user} notifications={<NotificationBell />} />
      </Suspense>
      <div className="workspace">
        <Suspense fallback={<Loading />}>{children}</Suspense>
      </div>
    </div>
  );
}
