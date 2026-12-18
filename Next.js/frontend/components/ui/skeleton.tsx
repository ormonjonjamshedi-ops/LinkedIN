import { cn } from "cn";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn("rounded-md bg-border motion-safe:animate-pulse", className)}
    />
  );
}
