import { steps } from "@olivervea/pipelines";
import { GITHUB_TOKEN, REGISTRY_MAP } from "../shared";

export const source = steps.gitHubSource({
  name: "source",
  description: "Fetches the commit from GitHub.",
  token: GITHUB_TOKEN,
});

export const build = steps.imageBuild({
  name: "build",
  description: "Builds the app image (API + SPA) with kaniko.",
  repository: "questionbank",
  registryMap: REGISTRY_MAP,
  timeoutSeconds: 1200,
});
