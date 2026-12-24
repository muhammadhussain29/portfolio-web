---
title: "Next.js with FastAPI: One Contract Between Two Languages"
subtitle: "Connecting a TypeScript frontend to a Python API with generated types, a private network path and errors both sides understand."
description: "Connect Next.js to a FastAPI backend: validate with Pydantic, generate TypeScript types from OpenAPI, call the API from the server and handle errors well."
publishedAt: 2026-12-24
category: Backend & Infrastructure
tags: [Next.js, FastAPI, Python, TypeScript, REST APIs]
cover: api
---

A Python backend beside a Next.js frontend is a sensible pairing when the work involves data processing or machine learning. The weak point is the space between them. Rename a field in Python, and TypeScript carries on believing in the old one until a user finds out.

FastAPI helps because it publishes an OpenAPI description of itself. This guide uses that description as the contract. It is a worked example for learning, not an account of a production system.

## The shape

```text
Browser  --->  Next.js server  --->  FastAPI  --->  Database
               session cookie        private network
               renders pages         rules and data
```

The browser talks only to Next.js, which has three benefits. The API can stay off the public internet, there is no CORS to configure, and tokens never reach client-side code.

If Next.js can do everything you need, leave FastAPI out. A second service means a second deployment, a second set of logs and a network call that can fail.

## Start with the Python models

```python title="api/main.py"
from enum import StrEnum
from itertools import count

from fastapi import FastAPI, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field

app = FastAPI(title="Tasks API", version="1.0.0")


class TaskStatus(StrEnum):
    open = "open"
    done = "done"


class TaskCreate(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    title: str = Field(min_length=1, max_length=120)


class Task(BaseModel):
    id: int
    title: str
    status: TaskStatus


tasks: dict[int, Task] = {}
next_id = count(1)


@app.get("/tasks", operation_id="listTasks")
def list_tasks() -> list[Task]:
    return list(tasks.values())


@app.post("/tasks", operation_id="createTask", status_code=status.HTTP_201_CREATED)
def create_task(body: TaskCreate) -> Task:
    task = Task(id=next(next_id), title=body.title, status=TaskStatus.open)
    tasks[task.id] = task
    return task


@app.get("/tasks/{task_id}", operation_id="getTask", responses={404: {"description": "Task not found"}})
def get_task(task_id: int) -> Task:
    if task_id not in tasks:
        raise HTTPException(status_code=404, detail="Task not found")
    return tasks[task_id]
```

The dictionary stands in for a database. The parts worth copying are the types:

- **Separate input and output models.** Clients can't set `id` or `status`, because `TaskCreate` doesn't have them.
- **`extra="forbid"`** rejects unknown fields instead of ignoring them, which exposes typos early.
- **Return annotations** become the documented response, and FastAPI filters the output to match.

Run it and open `/docs` for interactive documentation:

```bash
pip install "fastapi[standard]"
fastapi dev api/main.py
```

## Generate the TypeScript side

The same description is available as JSON. Turn it into types:

```bash
pnpm add openapi-fetch
pnpm add -D openapi-typescript
pnpm openapi-typescript http://127.0.0.1:8000/openapi.json -o src/lib/api/schema.d.ts
```

Then create one client, on the server only:

```ts title="src/lib/api/client.ts"
import "server-only";

import createClient from "openapi-fetch";
import type { paths } from "./schema";

export const api = createClient<paths>({ baseUrl: process.env.API_URL });
```

Paths, parameters, bodies and responses are now checked:

```tsx title="src/app/tasks/page.tsx"
import { api } from "@/lib/api/client";

export default async function TasksPage() {
  const { data, error } = await api.GET("/tasks", { signal: AbortSignal.timeout(5_000) });
  if (error || !data) throw new Error("Tasks could not be loaded");

  return (
    <ul>
      {data.map((task) => (
        <li key={task.id}>{task.title}</li>
      ))}
    </ul>
  );
}
```

Rename `title` in Python, regenerate, and `task.title` becomes a compile error. That is the point of the exercise.

It only works if the types are regenerated. Commit `schema.d.ts`, have your CI generate it again, and fail the build if `git diff --exit-code` reports a change.

These types describe what the API *promised*. They don't check responses at runtime. For an API you control that is a fair trade. For someone else's, validate the response as well.

## Two kinds of failure

FastAPI returns validation errors with status 422 and a list of problems:

```json
{
  "detail": [
    { "type": "string_too_short", "loc": ["body", "title"], "msg": "String should have at least 1 character" }
  ]
}
```

`loc` names the field, so it can be mapped to a form input. The messages are written for developers, so show your own wording:

```ts title="src/app/tasks/actions.ts"
"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/lib/api/client";

export async function createTask(_previous: string | null, form: FormData): Promise<string | null> {
  try {
    const { response } = await api.POST("/tasks", {
      body: { title: String(form.get("title") ?? "") },
      signal: AbortSignal.timeout(5_000),
    });
    if (response.status === 422) return "Enter a title of up to 120 characters.";
    if (!response.ok) return "The task wasn't saved. Try again in a moment.";
  } catch {
    return "The task service isn't responding. Try again in a moment.";
  }
  revalidatePath("/tasks");
  return null;
}
```

The `catch` covers the other kind of failure, where no response arrives at all. Always set a timeout. Without one, a stuck API becomes a stuck page.

## Who is calling?

A private network isn't authentication. FastAPI should verify every request itself. A dependency keeps that in one place:

```python title="api/auth.py"
from typing import Annotated

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

bearer = HTTPBearer()


def current_user_id(credentials: Annotated[HTTPAuthorizationCredentials, Depends(bearer)]) -> str:
    user_id = verify_access_token(credentials.credentials)  # signature, issuer, audience, expiry
    if user_id is None:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    return user_id


CurrentUserId = Annotated[str, Depends(current_user_id)]
```

Add `user_id: CurrentUserId` to an endpoint and it can't be reached without a valid token. Next.js reads the user's session from its [HTTP-only cookie](/blog/nextjs-http-only-cookie-sessions) and attaches a short-lived token when calling the API. If you use an identity provider, both services can [verify its tokens](/blog/integrating-keycloak-web-applications).

## `def` or `async def`?

This surprises people new to FastAPI:

- A plain `def` endpoint runs in a thread pool, so blocking calls are acceptable.
- An `async def` endpoint runs on the event loop. One blocking call inside it, such as `time.sleep` or a synchronous database driver, stalls every other request in that process.

If your libraries aren't asynchronous, use `def`. Heavy computation is different again, and belongs in a background worker.

## Before you ship it

- Types are generated and CI rejects drift
- Every call has a timeout and a message for when it fails
- The API verifies the caller, even on a private network
- `/docs` and `/openapi.json` are disabled or protected if the API is public
- Both services log a shared request ID, so one problem can be followed across them

Two languages in one product is manageable as long as the contract between them is generated rather than remembered. To run both services with one command, see [Docker for Next.js developers](/blog/docker-for-nextjs-developers).

## Related reading

- [Random Forest for fraud detection on imbalanced data](/blog/random-forest-fraud-detection-imbalanced-data)
- [Cookie sessions in Next.js, from login to logout](/blog/nextjs-http-only-cookie-sessions)
