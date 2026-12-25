# Voxel Builders

[Creators](https://voxel.tsx.md) · [Games and tools](https://voxel.tsx.md/?view=library) · [Suggest a project](https://github.com/nicu-chiciuc/voxel-builders/issues/new?template=project.yml)

A visual list of people experimenting with voxels. First attempts and unfinished demos are welcome. Select a handle to visit the creator or **Original post** to read their own words.

## Contribute

Send the original public URL in a suggestion or edit the [catalog](https://github.com/nicu-chiciuc/voxel-builders/blob/main/src/projects.json). Use a stable lowercase ID, the builder’s name and the section `creators` or `library`. Put the creator’s profile or the project homepage first, followed by their public demos. Keep different posts from the same project together. The order of the entries and demos determines their order on the site.

Use the neutral link label “Original post” for X posts. The site does not copy post text or display editorial descriptions. Only link media the builder makes available to share.

Run `pnpm refresh` after changing X links. This looks up public posts with FxTwitter, checks authorship against the URL and saves X-hosted media URLs. Review the changes before committing. Remove unavailable posts when refreshing. Videos and images load from the original hosts. Visitors never need to call the lookup API. If playback fails the original source stays available.

## Develop

Use Node 24 or newer and the pinned pnpm version. Run `pnpm install --frozen-lockfile` and `pnpm dev`. Run `pnpm build` to type-check, validate the catalog and build the static site. Run `pnpm test:browser` with Chrome installed to test the production build.

GitHub Actions calls the Samebase deployment workflow. Alchemy serves the build through Cloudflare Workers with Cloudflare state. Pushes to main deploy production. Same-repository pull requests get preview stages. Fork pull requests run without deployment secrets. Deployments require the repository secret CLOUDFLARE_API_TOKEN and variable CLOUDFLARE_ACCOUNT_ID.
