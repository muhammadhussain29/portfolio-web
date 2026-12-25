---
title: "Circuit Breakers, Retries and Retry Budgets in Node.js"
subtitle: "A retry fixes a small problem and makes a big one worse. Here is how to get the first without the second."
description: "Safe retries in Node.js: which requests can be repeated, backoff with jitter, a circuit breaker in TypeScript, and a retry budget that prevents retry storms."
publishedAt: 2026-12-25
category: Backend & Infrastructure
tags: [Resilience, Node.js, TypeScript, Load Balancing, REST APIs]
cover: circuit
---

A call to another service fails. You try again and it works. Problem solved, so you wrap every call in a loop with three attempts.

Then one day that service gets slow. Every caller now sends each request three times, to a service that is already struggling with one. The retries that hid small problems have just turned a slow afternoon into an outage.

Retries are useful. They need limits, and this article adds them one at a time.

## Which failures are safe to retry?

Ask one question: **could the first attempt have worked?**

| What happened | Did the server do the work? | Retry? |
| --- | --- | --- |
| Connection refused | No, it never got the request | Yes, any method |
| Timeout, or connection lost midway | Unknown | Only if repeating is harmless |
| `503 Service Unavailable` | Usually not | Only if repeating is harmless |
| `500 Internal Server Error` | Perhaps partly | Usually no |
| `400`, `401`, `404`, `422` | It answered properly | No, the answer won't change |

"Repeating is harmless" has a name: the request is **idempotent**. `GET`, `PUT` and `DELETE` are meant to be. `POST` isn't, unless you add an idempotency key that lets the server recognise the second attempt.

Charging a card twice is worse than showing an error.

## Wait, and don't wait in step

If a thousand clients fail at the same moment and all retry after exactly one second, the server gets a thousand requests at once, again. Adding randomness spreads them out. This is called *jitter*.

```ts title="backoff.ts"
/** Attempt 1 waits up to 200 ms, attempt 2 up to 400 ms, attempt 3 up to 800 ms. */
export function backoffMs(attempt: number, baseMs = 200, maxMs = 5_000): number {
  const ceiling = Math.min(maxMs, baseMs * 2 ** (attempt - 1));
  return Math.random() * ceiling;
}
```

If the response has a `Retry-After` header, follow it instead. The server knows better than your formula.

## The circuit breaker: stop asking

When a service has failed five times in a row, the sixth call will probably fail too. It will also hold a connection open and keep a user waiting for the timeout.

A circuit breaker remembers recent failures and refuses early. It has three states:

```text
             5 failures in a row
   CLOSED  ------------------------>  OPEN
     ^                                  |
     | trial call works                 | 10 seconds pass
     |                                  v
     +---------------------------  HALF-OPEN
                                        |
                trial call fails: back to OPEN
```

*Closed* means that requests flow, like current through a closed switch. In code:

```ts title="circuit-breaker.ts"
export class CircuitBreaker {
  private failures = 0;
  private openedAt: number | null = null;
  private trialRunning = false;

  constructor(
    private readonly threshold = 5,
    private readonly coolDownMs = 10_000,
  ) {}

  /** Ask before each call. Every `true` must be followed by success() or failure(). */
  tryAcquire(now = Date.now()): boolean {
    if (this.openedAt === null) return true;
    if (now - this.openedAt < this.coolDownMs || this.trialRunning) return false;
    this.trialRunning = true;
    return true;
  }

  success(): void {
    this.failures = 0;
    this.openedAt = null;
    this.trialRunning = false;
  }

  failure(now = Date.now()): void {
    this.failures += 1;
    if (this.trialRunning || this.failures >= this.threshold) this.openedAt = now;
    this.trialRunning = false;
  }
}
```

Details that are easy to get wrong:

- **One trial at a time.** Without `trialRunning`, all waiting traffic rushes in as soon as the cool-down ends, and knocks the service over again.
- **Always report the result.** If the client disconnects and you never call `success` or `failure`, the breaker waits for a trial that has already ended. Use `finally`.
- **Looking is not asking.** A dashboard that shows the state must not use up the trial. Keep a separate read-only method for that.
- **One breaker per server**, not one for the whole group.

"In a row" also has a consequence. If a server fails 30% of the time at random, five failures in a row are rare, so the breaker may stay closed for a long time. While load-testing [Nexus](/projects/nexus-load-balancer) this way, one run sent 367 requests to the faulty backend and another only 15, with the same settings. If you need to catch partial failures, count the failure rate over a time window instead.

## The retry budget: a limit for everyone

A limit per request isn't enough. With two retries allowed, a full outage still turns 1,000 requests into 3,000.

A budget looks at the total. Retries may add, say, 20% to recent traffic, and no more:

```ts title="retry-budget.ts"
export class RetryBudget {
  private requests = 0;
  private retries = 0;
  private windowStart = Date.now();

  constructor(
    private readonly ratio = 0.2,
    private readonly minimum = 10,
    private readonly windowMs = 10_000,
  ) {}

  recordRequest(): void {
    this.roll();
    this.requests += 1;
  }

  tryRetry(): boolean {
    this.roll();
    if (this.retries >= Math.max(this.minimum, this.requests * this.ratio)) return false;
    this.retries += 1;
    return true;
  }

  private roll(): void {
    if (Date.now() - this.windowStart < this.windowMs) return;
    this.requests = 0;
    this.retries = 0;
    this.windowStart = Date.now();
  }
}
```

When a few requests fail, there is plenty of budget and users notice nothing. When everything fails, the budget runs out quickly and the struggling service receives about 1.2 times its normal traffic instead of three times.

The minimum is for quiet periods. With four requests in the window, 20% would be less than one retry.

## Put together

```ts title="call.ts"
export async function callWithRetry(send: () => Promise<Response>, attempts = 3): Promise<Response> {
  budget.recordRequest();

  for (let attempt = 1; ; attempt += 1) {
    if (!breaker.tryAcquire()) throw new Error("Service unavailable, try again shortly");

    let response: Response | undefined;
    let error: unknown;
    try {
      response = await send();
    } catch (cause) {
      error = cause;
    }

    const failed = !response || response.status >= 500;
    if (failed) breaker.failure();
    else breaker.success();

    const retryable = !response || response.status === 503;
    if (!retryable || attempt === attempts || !budget.tryRetry()) {
      if (response) return response;
      throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, backoffMs(attempt)));
  }
}
```

Use this for idempotent requests only, and give `send` a timeout, for example with `AbortSignal.timeout(3000)`. A retry can't help with a call that never ends.

## Retry in one place

If the browser, the API and the API's HTTP client each make three attempts, one click can become 27 requests. Pick one layer, usually the one closest to the failure, and let the others pass the error on.

## What to remember

Retry only what is safe to repeat. Add jitter. Stop calling a service that keeps failing, and limit retries across all requests, not just within one. Then test it by breaking something on purpose.

## Related reading

- [Load balancing algorithms, explained with small code](/blog/load-balancing-algorithms-explained)
- [Secure webhooks: signatures, replays and idempotency](/blog/secure-idempotent-webhooks-nodejs)
