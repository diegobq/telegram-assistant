// ============================================================
// .railway/railway.ts — Railway Infrastructure as Code (IaC)
// ============================================================
//
// NOTE: the old `railway.json` / `railway.toml` (Config as Code) is DEPRECATED
// by Railway. New services cannot opt into it, and existing files stop being
// read on 2027-01-01 (hard cutoff). This file is the modern replacement.
//
// This file is NOT read automatically during a deploy. You apply it with the
// Railway CLI:
//
//   npm i -D railway            # SDK that provides the "railway/iac" types
//   railway link                # link to your Railway project/environment
//   railway config plan         # preview the changes (changes nothing)
//   railway config apply        # apply (asks for confirmation)
//
// Tip: `railway config init` can auto-generate a starting file from your
// package.json and GitHub remote.
//
// For a "Deploy from Docker Registry" service, you don't need this file at
// all: set the Healthcheck Path to "/" in the dashboard
// (Service → Settings → Health Check Path).

import { defineRailway, preserve, project, service } from "railway/iac";

export default defineRailway(() => {
  const bot = service("telegram-assistant", {
    build: {
      // Build from the root Dockerfile
      builder: "DOCKERFILE",
      dockerfilePath: "Dockerfile",
    },

    // The Dockerfile already sets `CMD ["node", "dist/index.js"]`, so `start`
    // is optional. Uncomment to override the container command.
    // start: "node dist/index.js",

    // Health endpoint served by the app on $PORT (see src/index.ts).
    // Railway only polls this during deploy; it returns 200 on "/" and "/health".
    healthcheck: "/",
    healthcheckTimeout: 30,

    env: {
      // Secrets — declare the names here; set the real values in the Railway
      // dashboard (or `railway variables`). Never commit the values.
      TELEGRAM_BOT_TOKEN: preserve(),
      PROVIDER_API_KEY: preserve(),

      // Non-secret config — adjust to your provider.
      PROVIDER_URL: "https://api.deepseek.com/v1/chat/completions",
      PROVIDER_MODEL_NAME: "deepseek-chat",
      SUPPORTED_LANGUAGES: "en|es",
      GUARD_RAILS:
        "Use a neutral, professional tone. Preserve line breaks and formatting.",
    },
  });

  // Adjust the project name to match your Railway project.
  return project("telegram-assistant", {
    resources: [bot],
  });
});
