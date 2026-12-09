import { implement, step, HelmRelease } from "@olivervea/pipelines";
import { check, checkSpa, health, serviceUrl } from "../lib/checks";

// The authenticated suite (`npm run test:beta`) needs a machine token, and central Dex (v2.45.1) has
// no client_credentials grant yet, so beta gets the same read-only checks as prod until it does.
export const betaTest = implement(step({
  name: "beta-test",
  description: "Read-only smoke test of beta: health, that the API needs a token, and the SPA.",
  image: "alpine:3.22",
  input: { release: HelmRelease },
  timeoutSeconds: 180,
}), async ({ release }, ctx) => {
  const url = serviceUrl(release);
  check((await health(ctx, url)).status === "ok", "/api/health is not ok");
  const books = await ctx.http.fetch(`${url}/api/books`);
  check(books.status === 401, `an anonymous GET /api/books answered ${books.status}, expected 401`);
  await checkSpa(ctx, url);
  ctx.log("beta smoke test passed", { url });
});
