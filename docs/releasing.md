# Releasing MIL-STD Icons to npm

This playbook walks through the one-time npm/GitHub setup and the repeatable release checklist for publishing `@mil-std-icons/core` and `@mil-std-icons/react` in lockstep.

## One-Time Setup

### 1. Create the `@mil-std-icons` npm Organization

1. Sign in to [npmjs.com](https://www.npmjs.com/) and create a free public organization named `mil-std-icons` (`@mil-std-icons`).
2. Confirm your npm account has two-factor authentication (2FA) enabled.

### 2. Configure Publishing Authentication (OIDC Trusted Publishing or `NPM_TOKEN`)

`.github/workflows/release.yml` grants `id-token: write` and passes `--provenance` so published packages carry Sigstore build provenance attestations. Choose one of the two authentication methods:

- **Option A — npm Trusted Publishing (OIDC, recommended):**
  1. For initial creation of brand-new packages, either publish `0.1.0` once using Option B or configure Trusted Publishing on the package settings in npmjs.com once the package exists.
  2. In each package's npm **Settings → Trusted Publisher → GitHub Actions**, link repository `bmullis/mil-std-icons` and workflow filename `release.yml`.
  3. Note: npm OIDC Trusted Publishing requires `npm >= 11.5.1` on the runner (upgrade npm in the workflow or switch the workflow's `node-version` to Node 24 when using tokenless OIDC).
- **Option B — Granular `NPM_TOKEN` GitHub Actions Secret:**
  1. On npmjs.com, create a **Granular Access Token** scoped to the `@mil-std-icons` organization with **Read and write** package permissions (and bypass 2FA for CI automation).
  2. Add the token as a repository secret named `NPM_TOKEN` under **GitHub Repository → Settings → Secrets and variables → Actions**.

### 3. Make the GitHub Repository Public

Before publishing with `--provenance` (which requires a public repository for Sigstore provenance links and public shield badges):

1. Review `git status`, open branches, and commit history to confirm no secrets, private paths, or draft artifacts exist.
2. In **GitHub Repository → Settings → General → Danger Zone**, change repository visibility to **Public**.
3. Verify the CI workflow (`.github/workflows/ci.yml`) is green on `main` and that GitHub Security Advisories are enabled under **Settings → Code security**.

## Pre-Release Rehearsal

### Local Tarball Inspection

Run the full verification suite and inspect packed tarballs before tagging:

```bash
pnpm typecheck
pnpm lint
pnpm format:check
pnpm build
pnpm test
pnpm test:e2e

PACK_DIR="$(mktemp -d)"
pnpm --filter @mil-std-icons/core --filter @mil-std-icons/react pack --pack-destination "$PACK_DIR"
for tarball in "$PACK_DIR"/*.tgz; do
  echo "=== $tarball ==="
  tar -tzf "$tarball"
done
tar -xOzf "$PACK_DIR"/mil-std-icons-react-*.tgz package/package.json
rm -rf "$PACK_DIR"
```

Confirm:

- Only `dist/`, `LICENSE-MIT`, `LICENSE-APACHE`, `README.md`, and `package.json` appear in each tarball (no `src/`, `test/`, or `.tsbuildinfo`).
- Every subpath in `packages/core/package.json` `exports` resolves to an existing `.js` and `.d.ts` file inside the packed tarball.
- `@mil-std-icons/react`'s packed `package.json` rewrites `"@mil-std-icons/core": "workspace:*"` to the concrete lockstep version (e.g. `"0.1.0"`).

### CI Dry-Run Rehearsal

1. Open **GitHub Actions → Release** (`.github/workflows/release.yml`).
2. Click **Run workflow** on `main` with `dry_run: true` (the default).
3. Confirm all checks pass and inspect the logged tarball file lists in the **Dry-run pack and inspect tarballs** step.

## Cutting and Publishing a Release (e.g. `v0.1.0`)

1. Ensure both `packages/core/package.json` and `packages/react/package.json` share the exact lockstep target version (e.g. `0.1.0`).
2. Update `CHANGELOG.md` with the release date and finalized notes, and commit on `main`.
3. Create and push an annotated Git tag matching `v<version>`:

```bash
git checkout main
git pull --ff-only
git tag -a v0.1.0 -m "v0.1.0"
git push origin v0.1.0
```

4. Monitor the triggered **Release** workflow in GitHub Actions until both `@mil-std-icons/core` and `@mil-std-icons/react` publish with provenance.
5. Verify both packages on npmjs.com and test installation in a clean temporary directory:

```bash
npm view @mil-std-icons/core version dist.tarball
npm view @mil-std-icons/react version dependencies peerDependencies
```

6. Create the GitHub Release for `v0.1.0` using the matching entry from [CHANGELOG.md](../CHANGELOG.md).
