# Contributing to Awesome Voxel Builders

[Send the original URL](https://github.com/nicu-chiciuc/awesome-voxel-builders/issues/new?template=project.yml). A first experiment is welcome. You can also edit the README directly.

## Editing the list

Give each person, team or studio one heading under **Creators**. List each demo once, regardless of where the creator shared it.

Lead with projects where players can dig, build, break things or experiment with how a world reacts. A 3D physics sandbox fits here even if it uses no voxels. When two projects fit equally well, put the smaller experiment first. Keep related work such as terrain flyovers, rendering studies and libraries further down the same list.

Put hands-on experiments above `<!-- Established games and related work -->` and established games and related projects below it. The site shuffles each group separately when the page loads. GitHub keeps the order you write here.

Check the creator’s recent and popular posts for the same project. Keep up to four links per bullet. Each row starts with the newest posts. Undated videos and other links follow in the order you add them. The README previews the first four illustrated demos. The site shows the full row.

Prefer posts with video or images. Save text-only posts for updates that help explain a demo, such as an engine change. Start the link label with “Note — ” to include one in the row. Readers can open the original text in place.

Choose one to three topics that describe what readers can see in the demos. Wrap each topic in backticks and separate them with spaces. Keep them on one line above the source links, below any generated previews. The site shows them under the creator’s name. They have no effect on the shuffle.

- **Breaking things** — Destruction, Structural collapse, Materials
- **Motion and simulation** — Object physics, Vehicles, Fluids, Fire
- **Worlds** — World generation, Terrain editing, Vegetation, Creatures
- **Making and playing** — Sculpting, Rendering, Animation, Tools, Multiplayer

Use **Structural collapse** when removing support brings down the rest of a structure. Use **Materials** when the demo shows how substances behave, such as glass shattering or wood splitting. **World generation** covers how a landscape or city is created. **Terrain editing** covers changing the ground by digging, carving or building it up.

```md
### <a id="sam"></a>Sam · [@sam](https://x.com/sam) · [Sand](https://example.org/)

`Fluids` `Structural collapse`

- [Water flow](https://x.com/sam/status/456 "Dec 20, 2026") · [Bridge collapse](https://x.com/sam/status/123 "Dec 19, 2026")
- [Play in browser](https://example.org/play)
```

Keep the anchor ID stable so shared previews keep working. Use the creator’s public display name. Link their handle to their profile and the project name to its homepage. You can omit the project for an unnamed experiment, leave its name unlinked, or use just the project link if there’s no public handle.

Use short link titles and canonical X links without tracking parameters. An optional date in quotes supplies the site caption. Label replies from someone else “Reply by @handle”. For a standalone image, use the label “Preview image”.

Run `pnpm refresh` after changing links. It sorts posts within each row, checks X credits with FxTwitter, caches the original post text and media URLs, and fills in preview images. The site displays the author’s words only when someone opens the media. Only link media that creators make available to share. Review the changes and run `pnpm build` before committing.

## Develop

Use Node 24 or newer and the pinned pnpm version. Run `pnpm install --frozen-lockfile` and `pnpm dev`. Run `pnpm build` to type-check, validate the catalog and build the static site. Run `pnpm test:browser` with Chrome installed to test the production build.

GitHub Actions calls the Samebase deployment workflow. Alchemy serves the build through Cloudflare Workers with Cloudflare state. Pushes to main deploy production. Same-repository pull requests get preview stages. Fork pull requests run without deployment secrets. Deployments require the repository secret CLOUDFLARE_API_TOKEN and variable CLOUDFLARE_ACCOUNT_ID.
