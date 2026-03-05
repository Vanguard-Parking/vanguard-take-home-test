import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";

export default function WorkflowsPage() {
  return (
    <main className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="mb-6">
        <Link
          href="/"
          className="inline-flex items-center text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4 mr-1" />
          Back to Home
        </Link>
      </div>

      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Workflows</h1>
        <p className="text-gray-600 mt-2">
          This page should reflect durable background processing with visible
          progress and failure states.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Step 2: Background Workflows</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-gray-600">
          <p>
            Choose a background processing approach and implement it in a way that
            would be supportable in production.
          </p>
          <ul className="list-disc list-inside space-y-2 text-sm">
            <li>Process jobs automatically in the background.</li>
            <li>Run a second DMV check stage after the first stage succeeds.</li>
            <li>Persist job state and show results on this page.</li>
            <li>Introduce random failures and implement retry/backoff handling.</li>
            <li>Prevent duplicate processing with idempotent job creation.</li>
          </ul>
        </CardContent>
      </Card>
    </main>
  );
}
