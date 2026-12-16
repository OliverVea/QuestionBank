import { checks } from "@olivervea/pipelines";
import { GITHUB_TOKEN } from "./shared";
import { build, source } from "./steps/source";
import { test } from "./steps/test";

// The app image (a tarball, pushed nowhere) and the typecheck and tests; not the figure service, whose ~3.5 GB image goes through the registry.
export const ci = checks({
  description: "Checks a pull request like a push before it deploys: the app image builds, `npm run typecheck` and `npm test`. Deploys nothing; the result is the pull request's `olve/ci` status, which Renovate's auto-merge waits for.",
  secrets: [GITHUB_TOKEN],
})
  .stage([source, from => ({ repo: from.input.repo, sha: from.input.sha })])
  .stage(build, test);
