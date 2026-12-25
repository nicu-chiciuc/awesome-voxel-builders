# Voxel Builders

[Browse the directory](https://voxel.tsx.md) · [Suggest a project](https://github.com/nicu-chiciuc/voxel-builders/issues/new?template=project.yml)

A directory of people building voxel games, engines and experiments. First prototypes, abandoned explorations and released games are all welcome. Related work includes other kinds of simulation and demos whose implementation we cannot confirm.

## Contribute

Open a suggestion with the original public URL, or edit [the catalog](https://github.com/nicu-chiciuc/voxel-builders/blob/main/src/projects.json) in a pull request. Give each project a stable lowercase ID, a short description in your own words, the builder's name, a category and relevant topics. Use existing topics when possible to connect projects. If a builder cites an inspiration, include the other project’s ID in `inspiredBy` and link the original statement. Group updates under the same project and credit the original builder. Public X posts and YouTube videos become inline embeds. Only link media that the creator makes available to share.

## Develop

Use Node 24 or newer and the pinned pnpm version. Run `pnpm install --frozen-lockfile` and `pnpm dev`. Run `pnpm build` to type-check, validate the catalog and build the static site. Run `pnpm test:browser` with Chrome installed to test the production build.

The SolidJS client uses URL parameters for project, topic, category, view and search. It loads X widgets as posts approach the viewport and YouTube players on demand. The website has no database or sign-in. Suggestions use GitHub Issues.

GitHub Actions calls the Samebase deployment workflow. Alchemy serves the build through Cloudflare Workers with Cloudflare state. Pushes to main deploy production. Same-repository pull requests get preview stages. Fork pull requests run without deployment secrets. Deployments require the repository secret CLOUDFLARE_API_TOKEN and variable CLOUDFLARE_ACCOUNT_ID.
