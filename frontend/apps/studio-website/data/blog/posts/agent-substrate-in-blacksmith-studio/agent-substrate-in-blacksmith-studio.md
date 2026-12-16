An AI agent that writes code needs a computer to work on. It needs somewhere to clone your repository, install its dependencies, run the tests and keep its changes until they are pushed. In Blacksmith Studio every agent gets one of its own: a **box**, a sandboxed container that nothing else can see into.

This post explains the problem those boxes create, the idea Google calls Agent Substrate that solves it, and how we built that idea into the studio.

## A box is quick to create and slow to fill

Starting a container takes about a second. But a new box is empty, and before it can do any useful work it has to fetch everything the project needs. This delay is called a **cold start**.

We measured it on a slow connection, so the times are best compared with each other rather than read as absolutes:

<!-- diagram:cold-start -->

A fresh box can spend ten minutes downloading before it writes a line of code.

## Agents work in bursts

An agent does not work without stopping. It builds a ticket, then waits while someone reviews the pull request. A comment arrives an hour later, or the next morning, and it goes back to work.

That leaves two poor choices:

- **Keep every box running.** Each one holds memory and CPU while it waits, so a server fits only a handful, most of them doing nothing.
- **Throw each box away when it goes quiet.** The studio used to do this after an hour of idle time. The next piece of work then cloned and installed everything again, paying the cold start in full every time.

<!-- diagram:bursts -->

There was a second cost. Every box started from one image of 2.8 GB, which carried Java, a full Gradle cache and two copies of Claude Code, whether the project needed them or not. On a self-hosted install that image was more than half of everything, and a server with 6 GB of disk could not install the studio at all.

## The idea: suspend the box instead of discarding it

Google describes a better model in [Agent Substrate](https://cloud.google.com/blog/products/containers-kubernetes/agent-substrate-available-on-gke), which it built for running agents on Kubernetes. Each agent’s box is treated as a long-lived thing that can sleep. When it goes quiet it is **suspended**: its CPU and memory are given back, its state is kept, and later that state is moved to cheaper object storage. When work arrives, it is **resumed** where it was.

We took the model rather than the product. Blacksmith Studio has to run in our cloud and also on a single self-hosted server running Docker, so we built the same lifecycle from parts every server already has: Docker volumes, an S3-compatible bucket and the studio’s own launcher.

## How a box lives in the studio

A box is always in exactly one of these states:

- **Running.** A container doing work, with its disk on a separate Docker volume.
- **Suspended.** After an hour of idle time, the container is removed and its volume stays on the server. CPU and memory are freed, nothing is copied, and resuming takes about a second.
- **Archived.** After a day suspended, or when suspended boxes fill their share of the server’s disk, the volume is packed, encrypted and moved to the bucket. Resuming takes as long as the download.

One rule runs through all three: **there is only ever one copy of a box.** It is on its server or in the bucket, never both, and never duplicated on the same disk.

### The box’s disk is a volume

A container normally keeps its files in its own layer, which disappears with it. The studio gives each box a Docker volume instead, a disk that outlives the container. Everything the agent builds up lives there: the checkout, uncommitted work, installed dependencies and toolchains. Suspending a box is therefore simply removing its container, and resuming it is starting a new container on the same volume.

<!-- diagram:box-volume -->

One kind of file is deliberately left out. Package managers such as npm and pip keep a download cache beside what they install, which is a second copy of the same packages. We measured 477 MB of npm cache next to 351 MB of installed dependencies. Those caches live in the container’s own layer, so they disappear on suspend and are never archived.

### Archiving streams to the bucket

When a box is archived, the launcher reads the volume as a stream, compresses it with zstd and encrypts it as it goes, uploading it in parts. No archive file is ever written to the server’s disk. Once the upload is confirmed, the volume is deleted.

<!-- diagram:archive-stream -->

Two choices keep this safe:

- **The backend signs, the launcher carries.** The bucket’s credentials never leave the studio’s backend. For each upload or download it hands the launcher a **presigned URL**, valid for ten minutes and for that one file only. The box itself never sees a URL or a key.
- **Each archive has its own key.** It is encrypted with AES-256-GCM, a form of **authenticated encryption**, so an archive that has been altered fails to open rather than opening wrong. The key is stored sealed in the studio’s database and forgotten when the box is deleted. A leaked archive opens nothing without it.

Archives are deleted after 30 days without use, or when the ticket’s work ends.

### No secrets are packed

Agents in the studio never hold credentials: every request leaves through a gate that adds the key on the way out. We checked the volume itself anyway, and found git had kept the gate’s address, which includes a short-lived token, in three places. Before a box is put away, the studio now clears all three, and sets them again on resume.

## Starting faster: a base for each project

Suspension helps a box that has already worked. A ticket’s first box still started empty, so the studio now keeps a **project base**: a box with the default branch checked out and its dependencies installed, archived in the bucket and rebuilt at most once a day when the branch has moved.

A new box restores the base, fetches the latest commits and is ready to work. On a Django and React project, a new box was ready in **69 seconds** instead of about **9.5 minutes** spent installing.

<!-- diagram:base-start -->

## A smaller image: tools when they are needed

The image no longer carries Java and Gradle for every project. It carries [mise](https://mise.jdx.dev/), which installs the versions of Java, Gradle, Maven, Go and other tools that a repository asks for, from their official sources.

Downloading a JDK into every box would undo the savings, so each server keeps one shared copy of the toolchains. Only the launcher can write to it; boxes can only read it. Ten Java projects on one server share one JDK.

<!-- diagram:toolchains -->

The sandbox image fell from 2.8 GB to about 1.5 GB, and a self-hosted install from 5.4 GB to about 3.9 GB. The disk a self-hosted server needs fell from 40 GB to 25 GB.

## What we left out for now

Google’s Agent Substrate saves a box’s memory as well as its disk, so running programs carry on exactly where they stopped. That technique is called **checkpoint and restore**. The studio keeps only the disk for now: on resume, the files are all there, and processes such as a dev server start again. Saving memory too, with gVisor’s checkpoint and restore, is the next step we are investigating.

## Why it matters

- **Agents pick up where they left off.** A review comment or a second attempt continues in the same tree, with its work and dependencies in place.
- **Idle agents cost almost nothing.** A quiet box gives back its CPU and memory, so one server can host far more agents.
- **Self-hosting fits on modest machines.** A smaller image and a capped share of disk mean the studio runs on servers that could not install it before.
- **Your code stays yours.** A box exists in one place at a time, archives are encrypted with their own keys, and on a self-hosted install they go to your own bucket.

Thank you for taking the time to read.
