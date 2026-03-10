import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { listValidationWorkflowJobs } from "@/app/api/parking-validations/services/workflow.service";
import { WorkflowsGrid } from "@/app/workflows/WorkflowsGrid";
import { ArrowLeft, Activity } from "lucide-react";

export default async function WorkflowsPage() {
  const jobs = await listValidationWorkflowJobs({ limit: 12 });

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-100 to-white py-12">
      <div className="container mx-auto px-4">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <Link
              href="/"
              className="inline-flex items-center text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Home
            </Link>
            <h1 className="text-3xl font-semibold text-slate-900">
              Validation Workflows
            </h1>
            <p className="text-sm text-slate-500">
              Durable background jobs run in the queue are listed below with live
              progress, errors, and results.
            </p>
          </div>
          <Badge className="uppercase tracking-wide" variant="info">
            <Activity className="mr-1 h-3.5 w-3.5" />
            Background
          </Badge>
        </div>
        <WorkflowsGrid initialJobs={jobs} />
      </div>
    </main>
  );
}
