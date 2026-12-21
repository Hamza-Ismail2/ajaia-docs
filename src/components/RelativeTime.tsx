"use client";

import { useEffect, useState } from "react";
import { relativeTime } from "@/lib/relativeTime";
import { Tooltip } from "./ui/Tooltip";

/** `now` comes from the server so the first render matches its HTML. */
export function RelativeTime({ date, now }: { date: Date; now: number }) {
  const [current, setCurrent] = useState(now);

  useEffect(() => {
    const timer = setInterval(() => setCurrent(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <Tooltip label={<FullDate date={date} />}>
      <time dateTime={date.toISOString()}>
        {relativeTime(date, Math.max(current, now))}
      </time>
    </Tooltip>
  );
}

// Only rendered on hover, so it can use the visitor's own locale and time zone.
const FullDate = ({ date }: { date: Date }) => (
  <>{date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}</>
);
