---
title: "WebSockets or Server-Sent Events? Choosing a Realtime Connection"
subtitle: "Most live features only need data to travel one way. That makes the simpler option the right one more often than you'd expect."
description: "WebSockets vs Server-Sent Events: how each works, reconnecting, authentication, proxies and scaling, with Node.js and React code to help you choose."
publishedAt: 2026-12-25
category: Next.js & React
tags: [WebSockets, Server-Sent Events, React, Node.js, Real-time]
cover: streams
---

"It should update live." The usual next step is to install a WebSocket library. Before you do, ask which way the data travels.

A dashboard, a notification bell, an order status, a progress bar: in all of them the server talks and the browser listens. For that, the web has a simpler tool, called Server-Sent Events (SSE).

## The short comparison

| | Server-Sent Events | WebSocket |
| --- | --- | --- |
| Direction | Server to browser | Both ways |
| Protocol | A normal HTTP response that doesn't end | Its own protocol, after an HTTP upgrade |
| Data | Text | Text and binary |
| Reconnecting | Built in | You write it |
| Custom headers from the browser | No | No |
| Good for | Feeds, progress, notifications, dashboards | Chat, games, shared editing |

And don't forget the third option. If updates every 30 seconds are fine, plain polling is easy to build, cache and debug.

## SSE is just a slow response

The server sends one response and keeps adding to it. Each message is a few lines of text followed by an empty line:

```text
id: 42
event: order
data: {"id":"A-17","status":"SHIPPED"}

```

The server side in Express:

```ts title="orders-stream.ts"
app.get("/api/orders/stream", (req, res) => {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    "X-Accel-Buffering": "no", // tells nginx not to collect the output first
  });
  res.write("retry: 3000\n\n");

  const unsubscribe = orders.subscribe((order) => {
    res.write(`id: ${order.version}\nevent: order\ndata: ${JSON.stringify(order)}\n\n`);
  });
  const heartbeat = setInterval(() => res.write(": still here\n\n"), 15_000);

  req.on("close", () => {
    clearInterval(heartbeat);
    unsubscribe();
  });
});
```

Lines that start with a colon are comments. The heartbeat stops proxies from closing a connection that looks idle.

The clean-up in `close` matters. Forget it, and every visitor who leaves the page leaves a subscription behind.

## Listen in React

```tsx title="useOrderUpdates.ts"
import { useEffect, useState } from "react";

export function useOrderUpdates() {
  const [orders, setOrders] = useState<Record<string, Order>>({});

  useEffect(() => {
    const source = new EventSource("/api/orders/stream");
    source.addEventListener("order", (event) => {
      const order = JSON.parse(event.data) as Order;
      setOrders((current) => ({ ...current, [order.id]: order }));
    });
    return () => source.close();
  }, []);

  return orders;
}
```

There's no reconnect code, because `EventSource` does it. When the connection drops, it waits, connects again and sends the last `id` it saw in a `Last-Event-ID` header. If your server can replay what came after that id, nothing is lost.

One exception: if the server answers with an error status such as `401`, the browser gives up for good. Watch for `source.readyState === EventSource.CLOSED` in an `error` handler, and send the user to sign in.

## When you need a WebSocket

Use one when the browser also talks often, with little delay: typing indicators, cursors, games. Sending a normal `fetch` for each of those would work, but with a lot of overhead.

You then have to write what SSE gives you:

```ts title="reconnecting-socket.ts"
export function connect(url: string, onMessage: (data: unknown) => void) {
  let socket: WebSocket;
  let attempt = 0;
  let stopped = false;

  const open = () => {
    socket = new WebSocket(url);
    socket.onopen = () => (attempt = 0);
    socket.onmessage = (event) => onMessage(JSON.parse(event.data));
    socket.onclose = () => {
      if (stopped) return;
      const wait = Math.random() * Math.min(30_000, 1_000 * 2 ** attempt);
      attempt += 1;
      setTimeout(() => !stopped && open(), wait);
    };
  };

  open();
  return () => {
    stopped = true;
    socket.close();
  };
}
```

The random wait is important. When you deploy, every client is disconnected in the same second. Without it, they all come back in the same second too.

You'll also need ping messages to notice dead connections, and a way to catch up on what was missed.

## Authentication, the awkward part

Neither API lets browser code set an `Authorization` header. You have two good options.

**Cookies.** Both send cookies to your own site. For WebSockets you must then check the `Origin` header during the handshake. The usual cross-origin rules don't cover WebSockets, so without that check another website could open a connection as your logged-in user.

**A ticket.** The client asks a normal endpoint, with its token, for a random code that works once and expires within a minute. It then connects with `?ticket=…`. If the URL ends up in a log file, the code in it is already useless.

Never put a long-lived token in the URL.

Think about time as well. A request is checked once, but a connection can stay open for days. If someone's access is removed, close their stream.

## Two things that surprise people

**The six-connection limit.** Over HTTP/1.1, browsers open about six connections to one site, across all tabs. Each open `EventSource` uses one. A user with six tabs open can't load anything more. HTTP/2 solves this by sharing one connection, so make sure that it's enabled in production.

**Something in the middle is waiting.** If messages arrive in clumps, or only when the stream ends, a proxy or a compression step is collecting them. Check the headers above, and turn off compression for the stream.

## More than one server

With two servers, an order changes on server A while the customer is connected to server B. The event has to cross over.

The common answer is Redis publish/subscribe: each server publishes its events, and each one passes everything it hears to its own clients.

```ts title="bus.ts"
await publisher.publish("orders", JSON.stringify(order));

subscriber.subscribe("orders");
subscriber.on("message", (_channel, message) => orders.emit(JSON.parse(message)));
```

Pub/sub doesn't store messages. If a server is briefly disconnected from Redis, it misses them. So treat events as a hint that something changed, and load the full state again after every reconnect.

My [Nexus](/projects/nexus-load-balancer) project uses both kinds of connection. The control dashboard gets its live data over SSE, with polling as a backup, because it only listens. A price ticker uses a WebSocket, because the client can tell the server which prices to follow.

## What to remember

Start with the direction of the data. If only the server talks, use SSE and enjoy the reconnecting you didn't have to write. If both sides talk a lot, use a WebSocket and plan for reconnects, origin checks and dead connections from the start.

## Related reading

- [Load balancing algorithms, explained with small code](/blog/load-balancing-algorithms-explained)
- [React Server vs Client Components](/blog/react-server-vs-client-components)
