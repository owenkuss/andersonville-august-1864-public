# Windows release guide

The static build is about 9 MB. A free public project repository is a good fit for [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits). There is no runtime backend. Paths are relative, including split modules and textures, so a project subdirectory works. The workflow follows [GitHub's custom Pages workflow](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages). Only dist is uploaded. The source repository also exposes research files if public.

The private development repository stays on origin. The [public preview](https://github.com/owenkuss/andersonville-august-1864-public) started at v0.110.0 with a single commit containing the identical files. Tags have matching version numbers but different commit IDs. The source is public. No Pages deployment has been run.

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

From the private development checkout, check every changed file for public suitability, including assets and source terms. Run the tests, database check, build and relevant browser checks. Commit and tag the reviewed release on main and push the branch and tag atomically to the private origin. From that clean checkout run the following command.

```powershell
node scripts/public-preview.js (git describe --tags --exact-match HEAD)
```

The script checks both repositories, the public chain from its first snapshot, and the previous version. It creates a new commit from the current tree with only the previous public commit as parent. It pushes only that commit and the corresponding public tag. It can safely recheck a completed release. Never push the development branch, development tags or a mirror directly to the public remote. Verify both Actions builds.

## Optional Pages hosting after license approval

Review the asset manifest and generated art, rights to contributions, historic provenance and limitations. If adopting the proposed MIT terms for original code, confirm the copyright line and run the rename below. If choosing another license, put the approved terms in LICENSE instead. Update README.md and the manifest to reflect the decision.

```powershell
Rename-Item -LiteralPath LICENSE.proposed.txt -NewName LICENSE
npm.cmd test
node scripts/database.js
npm.cmd run build
```

Publish the reviewed source snapshot first. In the public repository open **Settings → Pages → Build and deployment → Source → GitHub Actions**. Enable Actions if disabled. Pull requests and pushes to main run the build and checks. To publish use **Actions → Verify and publish → Run workflow**, choose **main** and check **Publish reviewed preview to GitHub Pages**. The manual CLI equivalent after enabling Pages is below.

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
