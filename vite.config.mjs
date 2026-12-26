import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { defineConfig } from "vite";
import pkg from "./package.json" with { type: "json" };

// Where the test Home Assistant reads the card (npm run watch:ha). Its config
// folder is set up by tests/manual/link_config.sh.
function testHaOutDir() {
  const www = join(
    process.env.HA_CONFIG_DIR ?? join(homedir(), "fsc-dev", "config"),
    "www"
  );
  if (!existsSync(www)) {
    throw new Error(
      `${www} does not exist: run tests/manual/link_config.sh first`
    );
  }
  return join(www, "flex-slider-card");
}

export default defineConfig(({ mode }) => {
  const isDebug = mode === "debug";
  const isTestHa = mode === "ha";

  return {
    define: {
      __VERSION__: JSON.stringify(pkg.version),
    },
    build: {
      minify: false,
      sourcemap: isDebug || isTestHa ? "inline" : false,
      lib: {
        entry: "src/flex-slider-card.js",
        name: "FlexSliderCard",
        formats: ["es"],
        fileName: () => "flex-slider-card.js",
      },
      rollupOptions: {
        external: [],
        treeshake: !isDebug,
        output: {
          codeSplitting: false,
        },
      },
      outDir: isTestHa ? testHaOutDir() : "dist",
      emptyOutDir: true,
    },
  };
});
