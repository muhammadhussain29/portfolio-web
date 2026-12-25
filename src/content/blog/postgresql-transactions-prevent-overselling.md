---
title: "Two Buyers, One Item: Preventing Overselling with PostgreSQL"
subtitle: "The code passes every test and still sells the last ticket twice. What transactions do about that, and what they don't."
description: "Stop race conditions in PostgreSQL: why read-then-write oversells stock, atomic conditional updates, row locks, deadlocks and constraints, with Prisma code."
publishedAt: 2026-12-25
category: AI & Data
tags: [PostgreSQL, Prisma, SQL, Transactions, TypeScript]
cover: transactions
---

One item is left. Two people press "Buy" in the same second. Both get a confirmation email.

Here's the code that did it:

```ts title="Looks right, isn't"
const product = await db.product.findUniqueOrThrow({ where: { id } });
if (product.stock < 1) throw new Error("Sold out");
await db.product.update({ where: { id }, data: { stock: product.stock - 1 } });
await db.order.create({ data: { userId, productId: id } });
```

You'll never see the bug while testing alone. It needs two requests that overlap:

```text
Request A                     Request B
read stock  -> 1
                              read stock  -> 1
1 is enough, continue
                              1 is enough, continue
write stock = 0
                              write stock = 0
create order                  create order
```

Both read before either wrote. This is called a **lost update**.

## "I'll use a transaction" isn't enough

Wrapping the code in a transaction sounds like the answer. It gives you one important thing: either all changes are saved, or none are. If creating the order fails, the stock goes back.

But it doesn't stop the overlap. PostgreSQL's default isolation level is *Read Committed*, and it lets two transactions read the same row at the same time. The timeline above can happen inside two perfectly good transactions.

You need one of the following as well.

## Fix 1: let the database do the check

Put the condition into the update itself:

```sql
UPDATE products
SET stock = stock - 1
WHERE id = 'p1' AND stock >= 1;
```

Then look at how many rows changed. One means that you got the item. Zero means it's sold out.

This works because an update locks the row. The second buyer's update has to wait for the first. When it continues, PostgreSQL checks the condition **again** against the new value, finds 0, and changes nothing.

With Prisma, `updateMany` lets you add the condition and returns the count:

```ts title="place-order.ts"
interface Line {
  productId: string;
  quantity: number;
}

export async function placeOrder(userId: string, lines: Line[]) {
  return db.$transaction(async (tx) => {
    for (const { productId, quantity } of lines) {
      const reserved = await tx.product.updateMany({
        where: { id: productId, stock: { gte: quantity } },
        data: { stock: { decrement: quantity } },
      });
      if (reserved.count === 0) throw new OutOfStockError(productId);
    }

    return tx.order.create({
      data: { userId, items: { create: lines } },
    });
  });
}
```

Now the transaction has a real job. If the third product is sold out, the error undoes the first two.

For counters, balances and stock, start here. It's one statement, it's fast, and there's no gap between the check and the change. The shop API in my [Nexus](/projects/nexus-load-balancer) project reserves stock this way.

Note `decrement` rather than `stock: product.stock - 1`. The first sends the calculation to the database. The second sends the result of an old one.

## Fix 2: lock the row first

Sometimes the decision needs real code: several values, a price rule, a call to a function. Then read the row and lock it in the same step:

```ts title="With a row lock"
await db.$transaction(async (tx) => {
  const [account] = await tx.$queryRaw<{ balance: number; credit_limit: number }[]>`
    SELECT balance, credit_limit FROM accounts WHERE id = ${accountId} FOR UPDATE
  `;
  if (!account || !mayWithdraw(account, amount)) throw new Error("Not allowed");
  await tx.account.update({ where: { id: accountId }, data: { balance: { decrement: amount } } });
});
```

`FOR UPDATE` means: I'm going to change this, so others who want to change it must wait. Ordinary reads continue as usual.

Keep such transactions short. Everyone else is queuing while you hold the lock, so never call another service, such as a payment provider, in the middle.

## Fix 3: notice the conflict afterwards

A person opens a form, edits for ten minutes, and saves. You can't hold a lock that long. Use a version number instead:

```ts title="Optimistic locking"
const saved = await db.document.updateMany({
  where: { id, version: loadedVersion },
  data: { body, version: { increment: 1 } },
});
if (saved.count === 0) throw new ConflictError("Someone else changed this document");
```

It's the same trick as in fix 1. The condition is now "nothing has changed since I looked".

## Deadlocks: two locks, wrong order

One customer orders a pen and a notebook. Another orders a notebook and a pen.

```text
A locks pen           B locks notebook
A waits for notebook  B waits for pen
```

Neither can continue. PostgreSQL notices after a moment and cancels one of them with an error.

The cure is simple: always lock in the same order.

```ts
const ordered = [...lines].sort((a, b) => a.productId.localeCompare(b.productId));
```

Loop over `ordered` in `placeOrder` and this deadlock can't happen. Because conflicts are still possible elsewhere, a sensible program also repeats a transaction once or twice when the database cancels it. Prisma reports that as error `P2034`.

## Let the table refuse nonsense

Application code changes, and someone will run a manual update one day. A constraint protects the data from all of it:

```sql
ALTER TABLE products ADD CONSTRAINT stock_not_negative CHECK (stock >= 0);
```

It's not a replacement for the fixes above, because the user would see an ugly error. It's the safety net below them. A unique constraint does the same for "one vote per person" or "one booking per seat", where there's no counter to compare.

## Prove it

A test that runs one request after another can't find this bug. Start them together:

```ts title="place-order.test.ts"
it("never sells more than there is", async () => {
  await db.product.update({ where: { id: "p1" }, data: { stock: 5 } });

  const results = await Promise.allSettled(
    Array.from({ length: 20 }, () => placeOrder("user-1", [{ productId: "p1", quantity: 1 }])),
  );

  expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(5);
  const product = await db.product.findUniqueOrThrow({ where: { id: "p1" } });
  expect(product.stock).toBe(0);
});
```

Run it against a real PostgreSQL. A mocked database has no locks, so it proves nothing here. Try the test on the broken version first and watch it fail.

## Which one, when?

| Situation | Use |
| --- | --- |
| Counter, stock, balance with a simple rule | Conditional update |
| The rule needs application code | `SELECT … FOR UPDATE` |
| Long edits by people | Version number |
| "Only one may exist" | Unique constraint |

## What to remember

A transaction makes changes happen together. It doesn't make requests take turns. Put the check in the update, look at the number of changed rows, lock in a fixed order, and add a constraint for the day when the code is wrong.

## Related reading

- [Secure webhooks: signatures, replays and idempotency](/blog/secure-idempotent-webhooks-nodejs)
- [Next.js with FastAPI: one contract between two languages](/blog/nextjs-fastapi-type-safe-full-stack)
