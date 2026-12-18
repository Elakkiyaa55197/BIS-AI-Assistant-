import { AlertCircle, CheckCircle2, Inbox, Info, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function LoadingState({ message = "Loading data..." }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-12 text-center">
      <Loader2 className="h-6 w-6 animate-spin text-navy-700" />
      <p className="mt-3 text-sm font-medium text-slate-600">{message}</p>
    </div>
  );
}

export function ErrorState({
  title = "Unable to load data",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-red-200 bg-red-50/60 px-6 py-10 text-center">
      <AlertCircle className="h-6 w-6 text-red-600" />
      <p className="mt-2 text-sm font-semibold text-red-900">{title}</p>
      <p className="mt-1 max-w-md text-xs text-red-700">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
          Retry request
        </Button>
      )}
    </div>
  );
}

export function EmptyState({
  title = "No matching records found",
  description,
}: {
  title?: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-12 text-center">
      <Inbox className="h-7 w-7 text-slate-400" />
      <p className="mt-3 text-sm font-semibold text-navy-900">{title}</p>
      <p className="mt-1 max-w-md text-xs text-slate-500">{description}</p>
    </div>
  );
}

export function NoticeBanner({
  tone = "info",
  title,
  description,
}: {
  tone?: "info" | "amber" | "emerald";
  title: string;
  description: string;
}) {
  const styles = {
    info: "border-navy-100 bg-navy-50/70 text-navy-900",
    amber: "border-amber-200 bg-amber-50/70 text-amber-900",
    emerald: "border-emerald-200 bg-emerald-50/70 text-emerald-900",
  }[tone];

  const Icon = tone === "emerald" ? CheckCircle2 : Info;

  return (
    <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-xs ${styles}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5 leading-relaxed opacity-90">{description}</p>
      </div>
    </div>
  );
}
