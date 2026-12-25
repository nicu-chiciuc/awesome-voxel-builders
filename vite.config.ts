import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import { parseCatalog } from "./src/readme.ts";

export default defineConfig({
  plugins: [
    solid(),
    {
      name: "readme-catalog",
      transform(markdown, id) {
        if (!id.endsWith("/README.md")) return;
        return {
          code: "export default " + JSON.stringify(parseCatalog(markdown)),
          map: null,
        };
      },
    },
  ],
});
