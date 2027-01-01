# Windows release guide

The static build is about 12 MB. The eight screenshots load only on the [still views page](https://owenkuss.github.io/andersonville-august-1864-public/views.html). Use `node scripts/views.js --public` to check the site with WebGL disabled and `node scripts/touch.js --public` to exercise touch controls in Chrome emulation. A free public project repository is a good fit for [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). There is no runtime backend. Paths are relative, including split modules and textures, so a project subdirectory works. The workflow follows [GitHub's custom Pages workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). Only dist is uploaded. The source repository also exposes research files if public.

The private development repository stays on origin. The [public preview](https://github.com/owenkuss/andersonville-august-1864-public) started at v0.110.0 with a single commit containing the identical files. Tags have matching version numbers but different commit IDs. [Open the public preview on GitHub Pages](https://owenkuss.github.io/andersonville-august-1864-public/). Only the public repository can deploy. Its main branch automatically publishes the preview after the tests, database check, build and third-party license comparisons pass. Both repositories run verification.

## Prepare locally

Install Node 24 as in README.md. Git and GitHub CLI were present on the development PC. On another Windows PC, use PowerShell to install missing tools, then open a new PowerShell window in the project folder.

```powershell
winget install --id Git.Git --exact
winget install --id GitHub.cli --exact
```

```powershell
git status --short --branch
git remote -v
gh auth status
```

If signed out, run `gh auth login --hostname github.com --git-protocol https --web`, finish the browser sign-in and run `gh auth setup-git`. Do not paste a token into any project file. Use [GitHub's private commit email](https://docs.github.com/en/account-and-profile/how-tos/email-preferences/setting-your-commit-email-address) from account Settings → Emails when setting up Git author information.

## Publish a tested source snapshot

Before testing a new preview, run `node scripts/next-preview.js v0.171.0` with the intended next tag. The script advances one preview and updates only the application version fields and the README marker. Review `git diff -- package.json package-lock.json README.md`. Dependency updates belong in separate, reviewed changes. Verify a clean install with `npm.cmd ci` in a disposable checkout or a fresh directory containing copies of the two package files. Keep the working installation in place when a preview server is using it.

From the private development checkout, check every changed file for public suitability, including assets and source terms. Run the tests, database check, build and relevant browser checks. Commit and tag the reviewed release on main and push the branch and tag atomically to the private origin. From that clean checkout run the following command.

```powershell
node scripts/public-preview.js (git describe --tags --exact-match HEAD)
```

Public snapshots credit the GitHub account signed in to the GitHub CLI on github.com. Check the active account with `gh api user --jq .login` before publishing. The script uses the account’s numeric ID and login to form its GitHub noreply address. It verifies the author and committer addresses before pushing.

The script checks both repositories, the public chain from its first snapshot, and the previous version. It creates a new commit from the current tree with only the previous public commit as parent. It pushes only that commit and the corresponding public tag. It can safely recheck a completed release. Never push the development branch, development tags or a mirror directly to the public remote. Verify both Actions builds.

## Public preview and licensed release

The first verified deployment was [public preview v0.129.0](https://github.com/owenkuss/andersonville-august-1864-public/commit/8d2775085fb1e821765addb0c57a9225b017b142). The [build and publish jobs](https://github.com/owenkuss/andersonville-august-1864-public/actions/runs/52183058605) succeeded. Both live pages returned HTTP 200 and the Chrome walkthrough passed on December 28, 2026 UTC. To run the same checks for a later release, wait for the publish job to finish and run `node scripts/browser.js chrome Balanced --public` in the matching checkout. The checks open a new browser session and save captures under `.cache/pages-chrome-*.jpg`.

The public preview uses the GitHub Actions source in Settings → Pages. A push to the public main branch updates the preview. Pull requests and private pushes cannot deploy it. Check the publish job and verify the walk at the project URL after each update. The separate manual release option requires an approved software license.

Review the asset manifest and generated art, rights to contributions, historic provenance and limitations. If adopting the proposed MIT terms for original code, confirm the copyright line and run the rename below. If choosing another license, put the approved terms in LICENSE instead. Update README.md and the manifest to reflect the decision.

```powershell
Rename-Item -LiteralPath LICENSE.proposed.txt -NewName LICENSE
npm.cmd test
node scripts/database.js
npm.cmd run build
```

After an approved LICENSE is present on main, the manual workflow can republish the licensed release. Use **Actions → Verify and publish → Run workflow**, choose **main** and check **Publish a licensed release to GitHub Pages**, or run the commands below.

```powershell
gh workflow run pages.yml --repo owenkuss/andersonville-august-1864-public --ref main -f publish=true
gh run list --repo owenkuss/andersonville-august-1864-public --workflow pages.yml --limit 5
```

Select the matching manual run in Actions. On success open the URL from the publish job. To query it from PowerShell, run the following inside the connected repository.

```powershell
$site = gh api 'repos/owenkuss/andersonville-august-1864-public/pages' --jq .html_url
(Invoke-WebRequest -UseBasicParsing -Uri $site).StatusCode
```

Expect 200. In a new browser window confirm that the project URL loads the artwork and a working 3D view, then check movement, E, pause, settings and audio. A successful workflow alone cannot verify the WebGL scene. Record the URL, commit, time and result. If the view fails, inspect the first failed asset request and ensure the workflow ran the relative-base build. To restore a previous functioning version, revert the offending change with a reviewed commit, push and dispatch again.
