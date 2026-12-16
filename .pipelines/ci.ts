import { checks } from "@olivervea/pipelines";
import { GITHUB_TOKEN } from "./shared";
import { build, buildFigures, source } from "./steps/source";
import { test } from "./steps/test";

// The app image (a tarball, pushed nowhere), the figure service image (pushed by content, so a deploy of the
// same services/figure-service reuses it and an unchanged one is skipped), and the typecheck and tests.
export const ci = checks({
  description: "Checks a pull request like a push before it deploys: the app and figure-service images build, `npm run typecheck` and `npm test`. Deploys nothing; the result is the pull request's `olve/ci` status, which Renovate's auto-merge waits for.",
  secrets: [GITHUB_TOKEN],
})
  .stage([source, from => ({ repo: from.input.repo, sha: from.input.sha })])
  .stage(build, buildFigures, test);
