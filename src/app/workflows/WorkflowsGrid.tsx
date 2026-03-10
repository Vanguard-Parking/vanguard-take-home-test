"use client";

import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, XCircle } from "lucide-react";
import { ValidationWorkflowWithSession } from "@/app/api/parking-validations/services/workflow.service";

const statusVariants: Record<string, Parameters<typeof Badge>[0]["variant"]> = {
  pending: "warning",
  running: "info",
  succeeded: "success",
  failed: "destructive",
};

const progressMap: Record<string, number> = {
  pending: 20,
  running: 60,
  succeeded: 100,
  failed: 100,
};

const formatDateTime = (value?: string | Date | null) => {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
};

type Props = {
  initialJobs: ValidationWorkflowWithSession[];
};

export function WorkflowsGrid({ initialJobs }: Props) {
  const [jobs, setJobs] = React.useState(initialJobs);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = React.useState(() =>
    new Date().toISOString(),
  );

  const refreshJobs = React.useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const response = await fetch("/api/validation-workflows?limit=12", {
        signal,
      });
      if (!response.ok) {
        throw new Error("Failed to load workflows");
      }
      const data: ValidationWorkflowWithSession[] = await response.json();
      setJobs(data);
      setLastUpdated(new Date().toISOString());
      setError(null);
    } catch (err) {
      if (signal?.aborted) return;
      setError(
        err instanceof Error ? err.message : "Unable to refresh workflows",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const controller = new AbortController();
    refreshJobs(controller.signal);
    const interval = window.setInterval(() => {
      refreshJobs(controller.signal);
    }, 5000);

    return () => {
      controller.abort();
      window.clearInterval(interval);
    };
  }, [refreshJobs]);

  return (
    <div className="grid gap-5">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>{loading ? "Refreshing workflows…" : "Latest snapshot"}</span>
        <span>
          Last updated {formatDateTime(lastUpdated)} {loading && "⟳"}
        </span>
      </div>
      {error && (
        <p className="text-sm text-red-600">
          Unable to refresh workflows: {error}
        </p>
      )}

      {jobs.length === 0 && (
        <Card>
          <CardContent className="text-sm text-slate-600">
            No workflows have run yet.
          </CardContent>
        </Card>
      )}

      {jobs.map((job) => (
        <Card key={job.id} className="shadow-xl">
          <CardHeader>
            <div className="flex items-start justify-between gap-4">
              <div>
                <CardTitle className="text-lg font-semibold text-slate-900">
                  Session {job.session?.locationName ?? job.sessionId}
                </CardTitle>
                <p className="text-xs uppercase tracking-wider text-slate-400">
                  Job {job.id}
                </p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <Badge variant={statusVariants[job.status] ?? "default"}>
                  {job.status}
                </Badge>
                <span className="text-xs text-slate-500">
                  {formatDateTime(job.createdAt)}
                </span>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between gap-6">
              <div className="flex-1 text-sm text-slate-600">
                {job.progress ?? "Pending progress message"}
              </div>
              <div className="text-xs text-slate-500">
                {job.completedAt
                  ? `Completed ${formatDateTime(job.completedAt)}`
                  : "In progress"}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-slate-900 to-slate-700"
                style={{
                  width: `${progressMap[job.status] ?? 0}%`,
                  transition: "width 300ms ease",
                }}
              />
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm text-slate-500">
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-400">
                  Location
                </p>
                <p className="text-slate-900">
                  {job.session?.locationName ?? "Unknown"}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-400">
                  License
                </p>
                <p className="text-slate-900">{job.session?.lpn ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-400">
                  Start
                </p>
                <p className="text-slate-900">
                  {formatDateTime(job.session?.startTime)}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wider text-slate-400">
                  Result
                </p>
                <div className="flex items-center gap-1 text-slate-900">
                  {job.result === true && (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      <span>Valid</span>
                    </>
                  )}
                  {job.result === false && (
                    <>
                      <XCircle className="h-4 w-4 text-red-500" />
                      <span>Invalid</span>
                    </>
                  )}
                  {job.result == null && (
                    <span className="text-slate-400">pending</span>
                  )}
                </div>
              </div>
            </div>

            {job.error && <p className="text-xs text-red-600">⚠ {job.error}</p>}

            {job.dmvStatus && (
              <div className="border-t border-slate-100 pt-3 text-sm text-slate-500">
                <p className="text-xs uppercase tracking-wider text-slate-400 mb-1">
                  DMV check
                </p>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      statusVariants[job.dmvStatus ?? "pending"] ?? "default"
                    }
                  >
                    {job.dmvStatus ?? "pending"}
                  </Badge>
                  <span className="text-slate-600">
                    {job.dmvProgress ?? "Pending DMV check"}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  {job.dmvResult === true
                    ? "DMV check passed"
                    : job.dmvResult === false
                      ? "DMV check flagged"
                      : "Result pending"}
                </p>
                <div className="text-xs text-slate-400 mt-1">
                  Started {formatDateTime(job.dmvStartedAt)} • Completed{" "}
                  {job.dmvCompletedAt
                    ? formatDateTime(job.dmvCompletedAt)
                    : "—"}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
