// Ensure Request is available while next/jest loads Next internals.
try {
  if (typeof global.ReadableStream === "undefined") {
    const { ReadableStream } = require("stream/web");
    global.ReadableStream = ReadableStream;
  }
  const { Request, Response, fetch, Headers } = require("undici");
  global.Request = global.Request || Request;
  global.Response = global.Response || Response;
  global.fetch = global.fetch || fetch;
  global.Headers = global.Headers || Headers;
} catch {
  // If undici isn't available, Jest will surface a clearer error later.
}

const nextJest = require("next/jest");

const createJestConfig = nextJest({
  dir: "./",
});

/** @type {import("jest").Config} */
const customJestConfig = {
  testEnvironment: "node",
  watchman: false,
  testMatch: ["**/tests/**/*.test.ts"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  clearMocks: true,
};

module.exports = createJestConfig(customJestConfig);
