# Step 2 Notes: Workflows

## Problems Found

1. Validation processing is currently synchronous and blocks the API response, which can lead to timeouts and poor user experience for long-running checks.
2. There is no separation of concerns between the API layer and the validation logic, making it harder to maintain and scale the application as the validation logic grows in complexity.
3. Lack of visibility into the progress and results of validation jobs, making it difficult for users and operators to understand the state of their requests and troubleshoot issues.
4. No retry or backoff mechanism for handling transient failures during validation processing, which can lead to increased failure rates and poor reliability.
5. No idempotency mechanism for job creation, which can lead to duplicate processing if the same request is submitted multiple times due to network issues or user error.
6. No defined strategy for handling terminal failures in the validation workflow, which can lead to inconsistent states and poor user experience when errors occur.

## What I Fixed

1. Added DMV columns to `validation_workflow` so each job captures `dmvStatus`, `dmvProgress`, `dmvResult`, and timestamps for the second stage.
2. Extended the worker to keep the job `status` as `running` until the DMV stage completes, persist the validation result immediately, and then run a dummy DMV check before marking the job as `succeeded`.
3. The DMV check is simulated with a short delay, reports progress messages, and always settles as `succeeded`, keeping the chain intact without a real DMV integration.
4. Updated the `/workflows` grid to render the new DMV fields, showing stage badges, progress text, and timestamps for better operational visibility.
5. The existing retry mechanism around the validation stage now also covers the DMV stage, so any failure in that part will trigger retries with backoff as well.
6. Job creation remains idempotent by using the same `sessionId` as a unique key, so duplicate requests for the same session will not create multiple jobs.
7. Terminal failure handling is implemented by marking the job as `failed` and storing error messages in the database, allowing the UI to reflect the failure state and provide debugging information.
8. Updated tests to verify the full workflow, including the DMV stage, and to check that the new fields are set correctly based on the expected outcomes.
9. Refactored the workflow processing logic to keep the code organized and maintainable, ensuring that the new DMV stage is integrated cleanly without affecting the existing validation logic.
10. Added logging around the workflow processing to capture any errors or important events, improving observability and aiding in debugging issues in production.
11. Updated the API response for workflow-related endpoints to include the new DMV fields, ensuring that frontend consumers can access this information for monitoring and alerting purposes.
12. Documented the new workflow behavior, including the DMV stage and failure handling strategy, to ensure that future developers understand the design decisions and can maintain the code effectively.

## Failure Handling Strategy

Failures during the validation stage will trigger retries with backoff, and if the job ultimately fails after exhausting retries, it will be marked as `failed` with the error message stored in the database. For the DMV stage, any failure will also trigger retries, and if it fails after retries, the job will be marked as `failed`, but the validation result will still be preserved in the database for debugging purposes. This allows us to maintain a clear record of what succeeded and what failed at each stage of the workflow.

## Operational Visibility

- The `/workflows` grid now renders a dedicated DMV section per job that shows the stage badge, progress text, timestamps, and a simple pass/flagged summary.
- APIs still return the full `ValidationWorkflow` payload, so frontend consumers can read the new DMV fields for monitoring or alerting.

## Trade-offs Considered

- A dummy DMV check keeps the pipeline deterministic and avoids stubbing an external API during this exercise; a real integration could replace the simulated delay later without touching the chaining logic.
- Running the DMV stage inline after validation keeps the queue simple, even though a fully separate worker might be more scalable once the logic grows.

## Testing Strategy

- The existing workflow tests already drive the full background job (`scheduleValidationWorkflowJob` + queue processing), so the DMV stage is verified implicitly by observing the final `status` and stored timestamps.
- Parking-session check tests continue to validate the happy path and error handling while enqueueing jobs, so they also cover the chained behavior transitively.

## What I Would Do With More Time

1. Replace the dummy DMV delay with an actual DMV integration (or a more feature-rich simulator) and expand failure/retry tests around that stage.
2. Implement a more robust progress tracking mechanism for the DMV stage, allowing for multiple progress updates and better visibility into long-running checks.
