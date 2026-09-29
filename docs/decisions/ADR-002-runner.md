# ADR 002: Runner Service

**Status:** Proposed (Spike S2 Complete)
**Context:** We need a sandboxed environment to execute and test untrusted Dart code for logic evaluation and advanced multi-file apps. Serverless (Vercel) cannot run the Dart SDK natively.
**Decision:** We will use a dedicated **Runner Service** containerized with the Dart SDK (hosted on a platform like Fly.io Machines or Cloud Run). The spike demonstrated that standard `dart test` can output JSON test results reliably.
**Consequences:**

- A cold start (image build/pull) takes ~1-2 seconds, but warm test execution (running the container) takes < 1 second.
- We must implement a REST API in the runner to accept code, inject it into the container, and return the test JSON.
- We must enforce strict sandbox policies (no network, time limits, memory limits) using tools like gVisor.
