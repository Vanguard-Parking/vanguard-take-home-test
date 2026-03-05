import Link from "next/link";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Car, ArrowRight, Workflow } from "lucide-react";

export default function Home() {
  return (
    <main className="container mx-auto px-4 py-12 max-w-3xl">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">
          Vanguard Take-Home Test
        </h1>
        <p className="text-lg text-gray-600 max-w-2xl mx-auto">
          This app simulates production parking operations. Build for correctness,
          reliability, and clear trade-off reasoning.
        </p>
      </div>

      <div className="space-y-6">
        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-green-100 rounded-lg">
                <Car className="h-6 w-6 text-green-600" />
              </div>
              <CardTitle>Step 1: Sessions &amp; Validations</CardTitle>
            </div>
            <CardDescription>
              Review parking sessions and validate them against recorded validations.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="text-sm text-gray-600">
                <p className="font-medium mb-2">The Problem:</p>
                <p className="text-gray-500 mb-3">
                  Validation behavior is currently under-specified and bulk checks
                  feel slow at higher volume.
                </p>
                <p className="font-medium mb-2">Your Task:</p>
                <p className="text-gray-500">
                  Implement robust validation logic (including edge cases), then
                  improve bulk-check execution behavior.
                </p>
              </div>
              <Link href="/sessions-validations">
                <Button className="w-full">
                  Open Sessions &amp; Validations
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow">
          <CardHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Workflow className="h-6 w-6 text-blue-600" />
              </div>
              <CardTitle>Step 2: Workflows</CardTitle>
            </div>
          <CardDescription>
              Move validation checks into a background processor of your choosing.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="text-sm text-gray-600">
                <p className="font-medium mb-2">The Problem:</p>
                <p className="text-gray-500 mb-3">
                  Validation checks are currently triggered manually. We want them to
                  run in the background with retry behavior and clear status visibility.
                </p>
                <p className="font-medium mb-2">Your Task:</p>
                <p className="text-gray-500">
                  Implement background workflow processing with chained DMV checks,
                  idempotency, and failure handling.
                </p>
              </div>
              <Link href="/workflows">
                <Button className="w-full" variant="outline">
                  Open Workflows
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-8 p-6 bg-gray-100 rounded-xl">
        <h2 className="text-lg font-semibold text-gray-900 mb-3">Tips</h2>
        <ul className="space-y-2 text-gray-600 text-sm">
          <li className="flex items-start gap-2">
            <span className="text-green-500 mt-1">•</span>
            <span>Focus on Step 1 before moving to Step 2.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-500 mt-1">•</span>
            <span>Timebox the exercise to 4-6 hours and document trade-offs clearly.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-green-500 mt-1">•</span>
            <span>Write tests for edge cases and failure paths, not only happy paths.</span>
          </li>
        </ul>
      </div>
    </main>
  );
}
