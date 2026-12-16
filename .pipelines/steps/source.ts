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

// The figure image is ~3.5 GB: too big to travel as a tarball, so it goes through the registry,
// and is rebuilt only when services/figure-service changes.
export const buildFigures = steps.imageBuild({
  name: "build-figures",
  description: "Builds the figure service image with kaniko and pushes it to registry.ovea.pro, unless an image of this exact services/figure-service is already there.",
  repository: "registry.ovea.pro/questionbank/figure-service",
  context: "services/figure-service",
  push: true,
  contentTag: true,
  // Installing torch and baking the model weights can go quiet for minutes.
  stallTimeoutSeconds: 1200,
  registryMap: REGISTRY_MAP,
  timeoutSeconds: 3600,
});

