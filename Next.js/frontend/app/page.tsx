"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { Loading, Problem } from "@/components/Common";

export default function Home() {
  const router = useRouter();
  const { user, loading, error, retry } = useAuth();
  useEffect(() => {
    if (!loading && !error) router.replace(user ? "/profile/" + user.id : "/login");
  }, [user, loading, error, router]);

  if (error) return <Problem error={error} retry={retry} />;
  return <Loading />;
}
