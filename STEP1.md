# Step 1 Notes: Sessions & Validations

## Problems Found

1. Lack of logging for incoming requests, making it harder to debug issues in production
2. Inconsistent error handling, with some errors returning a JSON response and others returning a generic error response
3. No clear business rules documented for handling overlapping sessions, stale data, and tie-breaking scenarios
4. Unnecessary Promise usage during parameters fetching during the check operation, which could be optimized for better performance
5. No type safety for request parameters, which could lead to runtime errors if invalid data is provided
6. No checks to determine if the session's validity needs to be recomputed based on the last checked time and the presence of newer relevant validations, leading to potential performance issues by performing unnecessary computations
7. Potential performance issues due to fetching all sessions without pagination or limits, which could lead to slow response times and increased server load as the number of sessions grows
8. Lack of validation for request parameters, which could lead to unexpected behavior or errors if invalid data is provided
9. Complicated fetch request parameters with new URL class usage, which could be simplified for better readability and maintainability
<!-- List concrete issues in correctness, performance, and API behavior -->

## What I Fixed

1. Added logging for incoming requests to both the session fetching and checking endpoints
2. Standardized error handling to return consistent JSON responses with appropriate status codes
3. Implemented a check to determine if the session's validity needs to be recomputed based on the last checked time and the presence of newer relevant validations, allowing us to skip unnecessary computations
4. Optimized the check operation by avoiding unnecessary Promise usage when fetching parameters, improving performance and reducing complexity
5. Added type safety for request parameters to ensure that invalid data is caught early and handled gracefully
6. Implemented strict logic for handling overlapping sessions, stale data, and tie-breaking scenarios, and documented these business rules clearly
7. Implemented pagination and limits for fetching sessions to improve performance and reduce server load as the number of sessions grows
8. Added validation for request parameters to ensure that invalid data is handled gracefully and does not lead to unexpected behavior or errors
9. Simplified fetch request parameters by using a more straightforward approach, improving readability and maintainability of the code

<!-- Describe the implementation and why -->

## Business Rules Chosen

Overlap Rule: Session is valid if it's validation overlaps the session window for the same lpn and location otherwise it's invalid. If there are multiple overlapping validations, the most recent one is used.
Stale Data Rule: Sessions that have not been updated within a specified time frame are considered stale and are marked as invalid.
Tie-Breaking Rule: In case of a tie between multiple valid sessions, the one with the highest priority is selected. Priority list is:

- startTime (later is higher priority)
- endTime (later is higher priority)
- createdAt (later is higher priority)
- id (lower is higher priority)

So in case of equal higher priority, the validations will be matched by the next priority from the list above until we find a single winner. If there are multiple validations with the same priority, the one with the lowest id will be selected.

<!-- Document overlap, stale-data, and tie-breaking rules -->

## Trade-offs Considered

1. Performance vs. Accuracy: I chose to implement a check to determine if the session's validity needs to be recomputed based on the last checked time and the presence of newer relevant validations. This allows us to skip unnecessary computations and improve performance, but it may lead to slightly less accurate results in cases where the session's validity has changed since the last check.
2. Simplicity vs. Flexibility: I opted for a straightforward approach to handling overlapping sessions and tie-breaking scenarios, which simplifies the implementation and makes it easier to understand. However, this approach may not be as flexible as a more complex solution that allows for more nuanced handling of these scenarios.
3. Type Safety vs. Development Speed: I added type safety for request parameters to ensure that invalid data is caught early and handled gracefully. While this adds an extra layer of safety, it also requires additional development time to implement and maintain, especially as the API evolves and new parameters are added.

<!-- Explain alternatives and why your approach is appropriate -->

## Validation and Error Handling

1. Implemented consistent error handling across all endpoints, returning JSON responses with appropriate status codes and error messages
2. Added validation for request parameters to ensure that invalid data is handled gracefully and does not lead to unexpected behavior or errors
3. Implemented logging for incoming requests and errors to facilitate debugging and monitoring in production
4. Setup a structured error response format to provide clear and actionable information to API consumers in case of errors

<!-- Explain request validation, API error shape, and expected failures -->

## Testing Strategy

Tests is implemented using a combination of unit tests for individual functions and integration tests for the API endpoints. Unit tests will focus on testing the core logic of the validation service, including the handling of overlapping sessions, stale data, and tie-breaking scenarios. Integration tests will cover the overall behavior of the API endpoints, including request validation, error handling, and response formatting.

<!-- Describe tests written and what they prove -->

## What I Would Do With More Time

1. Implement comprehensive unit and integration tests to cover all edge cases and ensure the robustness of the API
2. Add pagination and filtering capabilities for the frontend to allow for more efficient data retrieval and better user experience
3. Implement caching for frequently accessed data to further improve performance and reduce server load (based on redis for production)
4. Requests validation using a library like Zod to ensure that incoming data is properly validated and handled gracefully in case of invalid input
5. Implement a more sophisticated logging strategy, potentially using a logging library like Winston, to provide more detailed and structured logs for better debugging and monitoring in production
6. Correct error handling of front-end side to prevent unhandled promise rejections and ensure that errors are properly displayed to the user, show some user-friendly error messages instead of generic ones, and potentially implement retry logic for transient errors. Better have some error modal windows or some additioon UI elements to show errors in a more user-friendly way instead of just showing an error on the page so user can't do anything else until they refresh the page.
