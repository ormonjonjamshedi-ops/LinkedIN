"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useMe } from "@/lib/api";
import { Loading, Problem } from "@/components/Common";

export default function Home() {
  const router = useRouter();
  const me = useMe();
  useEffect(() => {
    if (me.isSuccess) router.replace(me.data ? "/profile/" + me.data.id : "/login");
  }, [me.isSuccess, me.data, router]);

  if (me.error) return <Problem error={me.error} retry={me.refetch} />;
  return <Loading />;
}
