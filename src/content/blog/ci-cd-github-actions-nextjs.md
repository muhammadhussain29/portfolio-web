---
title: "CI/CD for Next.js with GitHub Actions, One Step at a Time"
subtitle: "From \"please run the linter\" to a pipeline that checks every change and deploys only what passed."
description: "Set up CI/CD for Next.js with GitHub Actions: type checks, tests and builds in parallel, fast pnpm caching, safe secrets, a Docker image and a protected deploy."
publishedAt: 2026-12-25
category: Developer Tooling
tags: [CI/CD, GitHub Actions, Docker, Next.js, Deployment]
cover: pipeline
---

"Did you run the build before pushing?" If your team asks this, a computer should be answering it.

**Continuous integration** (CI) checks every change in the same way, on a clean machine. **Continuous delivery** (CD) takes a change that passed and gets it ready to release, or releases it. You can start with the first and add the second when you trust it.

This guide builds a pipeline for a Next.js project in steps. Each step is useful by itself.

## Step 1: make the checks runnable

A pipeline only runs commands. If they don't work on your own machine, fix that first:

```json title="package.json"
{
  "scripts": {
    "lint": "eslint",
    "typecheck": "next typegen && tsc --noEmit",
    "test": "vitest run",
    "build": "next build"
  }
}
```

`next typegen` creates the route types that a clean checkout doesn't have yet. Note `vitest run` as well: plain `vitest` may stay open and wait for changes.

## Step 2: run them on every pull request

```yaml title=".github/workflows/ci.yml"
name: CI

on:
  pull_request:
  push:
    branches: [main]

permissions:
  contents: read

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

jobs:
  check:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    strategy:
      fail-fast: false
      matrix:
        task: [lint, typecheck, test, build]
    steps:
      - uses: actions/checkout@v7
      - uses: pnpm/action-setup@v6
      - uses: actions/setup-node@v7
        with:
          node-version-file: .nvmrc
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm ${{ matrix.task }}
```

Going through it:

- **`permissions`** gives the job read access only. If a package you install turns out to be malicious, it can't change your repository with this token.
- **`concurrency`** stops the old run when you push again to the same pull request.
- **`matrix`** starts four jobs side by side. You wait for the slowest instead of the sum, and `fail-fast: false` shows you all the problems at once.
- **`--frozen-lockfile`** fails when `package.json` and the lockfile disagree, instead of quietly installing something else.
- **`timeout-minutes`** ends a job that hangs. The default is six hours.

`pnpm/action-setup` takes the pnpm version from the `packageManager` field in `package.json`. The Node.js version comes from `.nvmrc`. Local machines and CI then use the same ones.

Finally, open the branch settings on GitHub and make these checks **required** for `main`. Until you do, the pipeline only gives advice.

## Step 3: keep it fast

People work around a slow pipeline. Some honest ways to speed it up:

- Cache the package manager's store, as `cache: pnpm` does above. Don't cache `node_modules` itself.
- Cache `.next/cache` between builds with `actions/cache`, so that unchanged work is reused.
- Skip the expensive jobs when only documentation changed.

Measure before you optimise. The run page shows the seconds for each step, and it's often one step that takes most of the time.

## Step 4: handle secrets with care

Put secrets in the repository or environment settings and read them like this:

```yaml
      - run: pnpm db:migrate
        env:
          DATABASE_URL: ${{ secrets.DATABASE_URL }}
```

Four rules prevent most accidents:

1. Give a secret to the one step that needs it, not to the whole workflow.
2. Never print it. GitHub hides exact matches in logs, but not a changed form, such as base64.
3. Pull requests from forks don't receive your secrets. Keep it that way, and be careful with `pull_request_target`, which does have access to them.
4. Remember that every `NEXT_PUBLIC_` value ends up in the browser. It isn't a secret, wherever you store it.

Where your cloud provider supports it, use OpenID Connect to get a short-lived login for each run. A key that doesn't exist can't leak.

Also consider what you run. `actions/checkout@v7` is a tag, and its owner can move a tag. For actions by third parties, pin the full commit hash and let Dependabot suggest updates.

## Step 5: build once, deploy that

A common mistake is to test one build and deploy another. Build one artefact and move that same one from stage to stage. A [Docker image](/blog/docker-for-nextjs-developers) works well for this:

```yaml title=".github/workflows/release.yml"
name: Release

on:
  workflow_run:
    workflows: [CI]
    types: [completed]
    branches: [main]

permissions:
  contents: read
  packages: write

jobs:
  image:
    if: github.event.workflow_run.conclusion == 'success' && github.event.workflow_run.event == 'push'
    runs-on: ubuntu-latest
    env:
      IMAGE: ghcr.io/${{ github.repository }}:${{ github.event.workflow_run.head_sha }}
    steps:
      - uses: actions/checkout@v7
        with:
          ref: ${{ github.event.workflow_run.head_sha }}
      - run: echo "$TOKEN" | docker login ghcr.io -u "$GITHUB_ACTOR" --password-stdin
        env:
          TOKEN: ${{ github.token }}
      - run: docker build -t "$IMAGE" .
      - run: docker push "$IMAGE"
```

The image is named after the commit. You always know which code is running, and going back means starting an older name. A tag like `latest` can't tell you either of those things. Image names must be lowercase, so adjust the name if your repository has capitals in it.

For Next.js there's one catch. `NEXT_PUBLIC_` values are fixed during the build. If staging and production need different ones, you need two images, or you have to read the values on the server.

## Step 6: deploy, with a door

Add a job that uses a GitHub **environment**:

```yaml
  deploy:
    needs: image
    runs-on: ubuntu-latest
    environment: production
    concurrency: production
    steps:
      - run: ./deploy.sh # replace with your platform's command
```

In the settings of the `production` environment you can demand an approval and limit it to `main`. Its secrets are then only available to this job, after someone has agreed. `concurrency` makes sure that two deployments never run at the same time.

A deployment isn't finished when the command ends. Check that the site answers:

```bash
curl --fail --retry 10 --retry-delay 3 --retry-all-errors https://example.com/api/health
```

If that fails, start the previous image again. Practise it once on a quiet day. The first rollback shouldn't happen during an outage.

## Database changes need two steps

For a short time, the old and the new version run together. If a deployment renames a column, one of them breaks.

Split the change. First add the new column and let the code write both. Remove the old one in a later release, when nothing reads it any more. It feels slow, and it lets you deploy in the middle of the day.

## What to remember

Start with four commands on every pull request and make them required. Give jobs as few permissions as possible, build one image per commit, and put an approval in front of production. Add the rest when you feel the need for it.

## Related reading

- [Docker for Next.js developers](/blog/docker-for-nextjs-developers)
- [Testing React components with Vitest and Testing Library](/blog/testing-react-vitest-testing-library)
