# Releasing CYPhERX

CYPhERX uses manually approved, versioned releases. The `main` branch should remain in a working state.

## Before a release

- [ ] Review the changes included since the previous release.
- [ ] Update `CHANGELOG.md` and confirm the release notes are accurate.
- [ ] Choose the next version using Semantic Versioning:
  - **Patch** (`x.y.Z`): backward-compatible fixes.
  - **Minor** (`x.Y.0`): backward-compatible features.
  - **Major** (`X.0.0`): breaking changes.
- [ ] Confirm the package version in `package.json` matches the intended release.
- [ ] Run `bun run typecheck`.
- [ ] Run `bun test`.
- [ ] Run `bun run build`.
- [ ] Build the Docker image with `docker build -t cypherx:<version> .`.
- [ ] Verify the Docker image runs as the unprivileged `cypherx` user.
- [ ] Review the final changes and confirm no secrets, `.env` files or WhatsApp session data are included.

## Publish

Only publish after the owner has explicitly approved the release.

1. Create a version tag in the form `vX.Y.Z` on the reviewed commit.
2. Create a GitHub Release for that tag using the corresponding changelog entries.
3. Publish the Docker image with the matching version tag once the image registry has been selected.
4. Verify the GitHub Release and Docker image are available.

Do not move or reuse a published version tag. If a release needs correction, publish a new version.

## Deployment

Deploy the selected version explicitly. Do not use an unpinned `latest` image for a production deployment.

Keep `.env`, MongoDB credentials and WhatsApp authentication/session data outside the image. Back up persistent data before upgrading. An application rollback must not delete or reset that data.
