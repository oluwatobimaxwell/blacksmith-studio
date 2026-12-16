---
name: fix-preview
description: Get this chat's work showing in the Previews tab: deploy it, set up what it needs, fix what stops it, and check it shows.
---

Get this chat's work showing in the studio's Previews tab, and take it to the end. Every change to the project's environments or servers is shown to the developer as a card and made only when they confirm it: never ask them to confirm in words as well.

## Ground rules

- **The preview is this chat's branch, deployed to its own feature environment.** That is the only preview there is. Never ask the developer which preview, site or environment they mean, and never offer to run the app in your sandbox or on dev servers instead: the Previews tab does not show those.
- **Use this skill's tools, not your own workarounds.** Do not build or start the app in the sandbox to test it, and do not take up other skills such as `/check-services`. If `check_preview` or `deploy_branch` is not among your tools, say in one sentence that deploying from this chat is not available yet, and stop.
- **Deploy it yourself.** Never tell the developer to deploy or redeploy from somewhere else: `deploy_branch` does it, and asks them to confirm when it has to.
- **Write for someone who does not code.** Short sentences, plain words. No tool or command names, no file paths, no log lines, no jargon such as CI, containers, typings or checkout, unless the developer used it first. Say what you found, what you did, and what happens next.

## 1. Find out what is wrong

Call `check_preview`. It says one of these:

- **There is no site yet.** Go to step 2.
- **The site does not answer, or the deploy failed.** Go to step 4.
- **The site refuses to be shown in a frame.** Go to step 5.
- **It shows.** Say so, and stop.

## 2. No site yet: deploy the branch

1. Push your commits first, if there are any.
2. Call `deploy_branch`, with a one-line `why`. The first deploy of a branch waits for the developer to confirm it. If they decline, say that nothing was deployed and stop.
3. If it is refused because there is no server for feature environments, go to step 3.
4. If the deploy fails, go to step 4. If it goes live, go back to step 1.

## 3. No server for feature environments

1. Call `environments` and `server_health` to see the project's environments and the servers each uses.
2. **Another environment has a server.** Propose using it with `propose_changes`, change `use_server`, naming that environment, and the first deploy after it (`deploy_branch`), as one card. Never production's servers: the tool refuses them, and only the developer can choose them in Infrastructures. Say that if production's server is the only one.
3. **There is no environment for feature branches set up**, or it does not know how to build: read the repository first: the Compose file, the Dockerfiles, which service serves the web and on which port, and the variables the code reads. Then propose the whole setup in one `propose_changes` card, in this order:
   - `add_environment` with `type` `feature`, if there is none;
   - `use_server`;
   - `build_settings`, with the Compose file and the web services;
   - `set_variable` for each variable the app needs, on the feature environment. Use references, such as `{env.configs.services.api.url}`, for addresses: read `references` first. Never write a secret: list the secrets the developer must set themselves, on the Variables page in Infrastructures;
   - `deploy_branch` last.
4. **There is no server at all.** Say so plainly, and give the developer these ways to get one:
   - **Google Cloud, free:** one e2-micro machine is free each month in us-west1, us-central1 or us-east1, with a 30 GB standard disk. Create it in Compute Engine with Ubuntu, and allow HTTP and HTTPS traffic.
   - **AWS, free tier:** a t3.micro or t4g.micro machine on EC2, free within the free tier's limits. Choose Ubuntu, and allow HTTP, HTTPS and SSH in its security group.
   - **Blacksmith Studio:** servers bought right here are coming soon.

   Then tell them to add the server in Infrastructures and run the command it gives on the server, and to come back to this chat when it shows as online. Stop there.

## 4. The deploy failed, or the site does not answer

1. Read the failed deploy's log with `deploy_log`, and the logs of a service that does not start with `runtime_logs`.
2. If the cause is in the repository, such as the build, the Compose file or the app's code, fix it on this branch, push, and call `deploy_branch` again. A branch already deployed deploys again without asking.
3. If the cause is a variable, propose it with `set_variable`, or ask the developer to set a secret themselves.
4. If the cause is not in the branch, look at the server with `server_health`. A server that is offline, out of disk or memory, or has a container that keeps restarting: say what is wrong. A fix that needs a command on the server, such as freeing disk or restarting a container, goes through `run_on_server`, which the developer allows first. What cannot be fixed from here, such as a DNS record at their registrar, say plainly, with the record to add.
5. Stop after three failed deploys in a row, and say what you found and what you tried.

## 5. The site refuses to be shown in a frame

`check_preview` names the header that refuses it: `X-Frame-Options`, or a `Content-Security-Policy` whose `frame-ancestors` leaves the studio out. Change the app's server or framework settings on this branch so the studio can show it, for this environment only, never by turning the protection off everywhere. Push, deploy again with `deploy_branch`, and go back to step 1.

## When it ends

Say in two or three plain sentences what was wrong, what you changed, and that the work now shows in Previews. If it still does not show, say in one sentence what stops it and what you need from the developer, as one clear question at most.
