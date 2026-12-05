"use client";
import { useEffect, useRef } from "react";
import { addDays, parts, weekStart } from "@/lib/dates";
import { Block, DropSlot, H0, H1, HH, HourLines, useShell } from "./shell";

/** Monday to Sunday. Drag a block to move it; drop a task on any day to plan it. */
export function WeekView() {
  const { today, itemsFor, nowHour } = useShell();
  const start = weekStart(today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const root = useRef<HTMLDivElement>(null);
  const scrolled = useRef(false);
  useEffect(() => {
    const view = root.current?.closest(".view");
    if (nowHour == null || scrolled.current || !view) return;
    scrolled.current = true;
    view.scrollTop = Math.max(0, (nowHour - H0 - 2) * HH);
    const col = root.current?.querySelector<HTMLElement>(".wc.tod");
    if (col) view.scrollLeft = Math.max(0, col.offsetLeft - 70);
  }, [nowHour]);
  return (
    <div className="week" ref={root}>
      <div className="wh">
        <div />
        {days.map((d) => (
          <div key={d} className={d === today ? "tod" : ""}>
            {parts(d).toLocaleDateString("en-US", { weekday: "short" })}
            <b>{parts(d).getDate()}</b>
          </div>
        ))}
      </div>
      <div className="wb" style={{ height: (H1 - H0) * HH }}>
        <div className="wlines">
          <HourLines />
        </div>
        <div className="wgut">
          <HourLines />
        </div>
        {days.map((d) => (
          <div key={d} className={`wc${d === today ? " tod" : ""}`} data-day={d}>
            {itemsFor(d).map((it) => (
              <Block key={it.key} item={it} past={d < today || (d === today && nowHour != null && it.e <= nowHour)} />
            ))}
            {d === today && nowHour != null && nowHour >= H0 && nowHour <= H1 && <div className="nowl" style={{ left: 0, top: (nowHour - H0) * HH }} />}
            <DropSlot day={d} />
          </div>
        ))}
      </div>
    </div>
  );
}
