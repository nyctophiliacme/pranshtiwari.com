import { formatDateRange } from "@/lib/resume";

interface DateRangeProps {
  start: string;
  end: string | null;
  label: string;
}

export function DateRange({ start, end, label }: DateRangeProps) {
  return (
    <div
      className="shrink-0 text-[13px] tabular-nums text-muted-foreground print:text-[10px] print:leading-none"
      title={`${label}: ${start} to ${end ?? "Present"}`}
    >
      {formatDateRange(start, end)}
    </div>
  );
}
