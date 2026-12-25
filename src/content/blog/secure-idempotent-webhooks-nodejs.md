---
title: "Secure Webhooks in Node.js: Signatures, Replays and Idempotency"
subtitle: "A webhook is a public endpoint that changes your data. Four checks make sure that it does so once, and only for the right sender."
description: "Handle webhooks safely in Node.js: verify an HMAC signature over the raw body, block replays, process each event once, and return the right status codes."
publishedAt: 2026-12-25
category: Identity & Security
tags: [Webhooks, Security, Node.js, PostgreSQL, Payments]
cover: webhooks
---

A payment provider tells you about a successful payment by sending a request to your server. Your handler marks the order as paid.

Now look at it from the outside. It's a public URL, it needs no login, and it marks orders as paid. Anyone who finds it can send it a request.

A safe handler answers four questions, in this order.

1. Did the right sender write this?
2. Was it written recently?
3. Have we already handled it?
4. Does it make sense for the current state?

## 1. Verify the signature

You and the provider share a secret. The provider uses it to calculate a signature (an HMAC) over the message and sends that in a header. You repeat the calculation and compare.

Formats differ between providers. Many put a timestamp and a signature in one header:

```http
POST /webhooks/payments HTTP/1.1
Content-Type: application/json
X-Signature: t=1798185600,v1=5f8b…

{"id":"evt_91","type":"payment.succeeded","data":{"orderId":"A-17"}}
```

```ts title="signature.ts"
import { createHmac, timingSafeEqual } from "node:crypto";

export function verify(secret: string, rawBody: Buffer, header: string | undefined, toleranceSeconds = 300): boolean {
  const match = /^t=(\d+),v1=([0-9a-f]{64})$/.exec(header ?? "");
  if (!match) return false;

  const [, timestamp, signature] = match;
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (age > toleranceSeconds) return false;

  const expected = createHmac("sha256", secret).update(`${timestamp}.`).update(rawBody).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}
```

Two details decide whether this works.

**Use the raw bytes.** The signature covers the exact text that was sent. If a JSON parser reads the body first and you call `JSON.stringify` on the result, a space or the order of keys may change, and valid messages fail. In Express, give this one route a raw parser and register it *before* the global JSON parser:

```ts title="app.ts"
app.post("/webhooks/payments", express.raw({ type: "application/json", limit: "256kb" }), handlePayment);
app.use(express.json());
```

In a Next.js Route Handler, read `await request.arrayBuffer()` instead of `request.json()`.

**Use `timingSafeEqual`.** An ordinary comparison stops at the first different character, so its duration reveals how much of a guess was right. This function always takes the same time. It throws if the lengths differ, which the pattern above rules out.

If your provider has an official library that verifies signatures, use that. It knows about details such as changing the secret without downtime.

## 2. Reject old messages

Suppose someone copies a valid request from a log file. The signature is right, and it will be right forever.

That's why the timestamp is part of the signed text. An attacker can't change it without breaking the signature, so you can refuse anything older than five minutes. Keep your server's clock synchronised, or you'll reject real messages.

## 3. Handle each event once

Providers send again when they don't get an answer in time. Sometimes your server did the work and only the answer got lost. Receiving the same event twice is normal, not an error.

Checking first and saving later isn't safe:

```ts title="Has a race"
if (await db.webhookEvent.findUnique({ where: { id: event.id } })) return;
// a second copy of the same event can pass the check right here
await markAsPaid(event);
await db.webhookEvent.create({ data: { id: event.id } });
```

Let the database decide. Make the event ID a primary key, insert it first, and do the work in the same transaction:

```ts title="handle-payment.ts"
import type { Request, Response } from "express";

export async function handlePayment(req: Request, res: Response) {
  if (!verify(process.env.WEBHOOK_SECRET!, req.body, req.header("x-signature"))) {
    return res.status(401).json({ error: "Invalid signature" });
  }

  const event = eventSchema.parse(JSON.parse(req.body.toString("utf8")));

  try {
    await db.$transaction(async (tx) => {
      await tx.webhookEvent.create({ data: { id: event.id, type: event.type } });
      await applyPayment(tx, event);
    });
  } catch (error) {
    if (isUniqueViolation(error)) return res.json({ received: true, duplicate: true });
    throw error; // becomes a 500, so the provider tries again
  }

  return res.json({ received: true });
}

const isUniqueViolation = (error: unknown) =>
  typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
```

If two copies arrive together, one insert wins. The other waits, and then fails on the primary key. If the work fails, the insert is rolled back too, so the next attempt gets a clean start.

`P2002` is Prisma's code for a unique constraint. Check that it was the event's own constraint if `applyPayment` can hit another one.

## 4. Expect the wrong order

Events can arrive out of order. "Refunded" may come before "paid". So don't let an event simply set a status. Say which change is allowed:

```ts title="apply-payment.ts"
const result = await tx.order.updateMany({
  where: { id: event.data.orderId, status: "PENDING" },
  data: { status: "PAID" },
});
// count is 0 when the order is unknown or no longer pending: nothing to do
```

For important values, use the event only as a signal and ask the provider's API for the current state. Then the order of arrival stops mattering.

Compare the amount and the currency with your own order as well. "Payment succeeded" doesn't tell you that it was the *right* payment.

## Answer correctly, and quickly

The status code is an instruction to the sender:

| Situation | Answer | What the provider does |
| --- | --- | --- |
| Handled, or a duplicate | `200` | Stops |
| Valid, but nothing for you to do | `200` | Stops |
| Signature is wrong | `401` or `400` | Shows an error in its log |
| Your database is down | `500` | Tries again later |

The second row is often missed. If you answer `404` for an unknown order, the provider keeps trying for days, and may switch your endpoint off.

Providers also have a time limit, usually some seconds. Sending emails and creating PDFs should happen in a background job. Save the event, add a job to a queue, and answer.

## Test it like an attacker

Write a small script that signs a sample event, then check these cases:

- a valid event works, and sending it again changes nothing
- one changed character in the body gives `401`
- a timestamp from an hour ago gives `401`
- twenty copies sent at the same time have one effect
- with the database stopped you get a `500`, and the retry works

The fourth is the one that finds real bugs.

I used this structure for the payment webhook in [Nexus](/projects/nexus-load-balancer), where three copies of the API can receive the same event at the same moment.

## What to remember

Check the signature over the raw body, refuse old messages, let a primary key guarantee "once", and only allow sensible changes of state. Answer `200` when there's nothing left to do, and an error only when trying again could help.

## Related reading

- [Preventing overselling with PostgreSQL transactions](/blog/postgresql-transactions-prevent-overselling)
- [Circuit breakers, retries and retry budgets](/blog/circuit-breakers-retries-retry-budgets)
