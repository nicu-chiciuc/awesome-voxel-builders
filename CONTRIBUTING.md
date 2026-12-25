# Contributing to Voxel Builders

[Send the original URL](https://github.com/nicu-chiciuc/voxel-builders/issues/new?template=project.yml). A first experiment is welcome. You can also edit the README directly.

## Editing the list

Group people, teams and studios under **Creators** regardless of which platform they use. Use their public display name and link their handle to their profile. Put games and tools under **Games and tools**. If both belong here, list the clips once under the creator and link to that heading from the game with `[Demos by @sam](#sam)`.

Each creator or game has one heading. Put the original links in bullets below it. For example, a creator with two posts and a playable demo looks like this.

```md
### <a id="sam"></a>Sam · [@sam](https://x.com/sam)

- [Bridge collapse](https://x.com/sam/status/123 "Dec 19, 2026") · [Water flow](https://x.com/sam/status/456 "Dec 20, 2026")
- [Play in browser](https://example.org/)
```

Keep the anchor ID stable so shared previews keep working. For a game, link the studio name to the game’s homepage. Use short topic labels and canonical X links without tracking parameters. An optional date in quotes supplies the site caption. Label replies from someone else “Reply by @handle”. For a standalone image, use the label “Preview image”.

Run `pnpm refresh` after changing links. It checks X credits with FxTwitter, updates the media cache and fills in the preview images. Only link media that creators make available to share. Review the changes and run `pnpm build` before committing.

## Develop

Use Node 24 or newer and the pinned pnpm version. Run `pnpm install --frozen-lockfile` and `pnpm dev`. Run `pnpm build` to type-check, validate the catalog and build the static site. Run `pnpm test:browser` with Chrome installed to test the production build.

GitHub Actions calls the Samebase deployment workflow. Alchemy serves the build through Cloudflare Workers with Cloudflare state. Pushes to main deploy production. Same-repository pull requests get preview stages. Fork pull requests run without deployment secrets. Deployments require the repository secret CLOUDFLARE_API_TOKEN and variable CLOUDFLARE_ACCOUNT_ID.
