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
          This page should reflect your chosen background processing approach.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Step 2: Background Workflows</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-gray-600">
          <p>
            Choose an approach for processing validation checks in the background.
            There is no single right answer here—focus on making your reasoning clear.
          </p>
          <ul className="list-disc list-inside space-y-2 text-sm">
            <li>Process jobs automatically in the background.</li>
            <li>Add a second job that runs after the first job finishes.</li>
            <li>The second job should be called DMV check and return the owner's name and address (exact data structure is undefined).</li>
            <li>Show the jobs that ran and their results on this page.</li>
            <li>Introduce a random error in the job execution and decide how you want to handle it.</li>
          </ul>
        </CardContent>
      </Card>
    </main>
  );
}
