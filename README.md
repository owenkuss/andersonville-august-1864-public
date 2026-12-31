# Andersonville · August 17, 1864

**[Open the walk](https://owenkuss.github.io/andersonville-august-1864-public/)** · [See ten views without WebGL](https://owenkuss.github.io/andersonville-august-1864-public/views.html) · [Search prisoner records](https://owenkuss.github.io/andersonville-august-1864-public/records.html)

Use a browser with WebGL 2. Choose **Enter the stockade**, move with **W A S D** and look around with the mouse or arrow keys. Press **P** to pause.

On touchscreens, drag the lower-left circle to move and swipe the view to look. Center a nearby figure and tap **Inspect**. Use the upper-right pause button to open the plan, change settings or leave the walk.

A desktop, first-person reconstruction of Camp Sumter, the Confederate prison in Georgia. This **public source preview** includes captivity, illness, malnutrition and human suffering. You observe without taking part. There is no score or goal.

The real-time walk is procedural and still short of photorealism. The title image and faces are generated interpretations. The [evidence register](HISTORICAL_SOURCES.md) explains the date, dimensions and uncertain details.

![In the simulation, a bare lane leads downhill past improvised shelters toward the crowded opposite slope.](docs/stockade-view.jpg)

*Opening view and [ten captioned stills](https://owenkuss.github.io/andersonville-august-1864-public/views.html) captured in the v0.186.0 walk at 1280 × 720 on Balanced quality. Each gallery caption links to a source for comparison. Select **Start the walk here** to enter the scene from that camera position. The animation continues when you enter.*

[Stockade Branch](docs/stockade-branch.jpg) · [Wet ground](docs/stockade-marsh.jpg) · [Vegetation by the deadline](docs/stockade-rail.jpg) · [Clothing close-up](docs/stockade-clothing.jpg) · [Stitched knee repair](docs/stockade-repair.jpg) · [Stockade plan](docs/stockade-plan.jpg)

In [Prisoner records](https://owenkuss.github.io/andersonville-august-1864-public/records.html#scope=walk), expand a biography and select **Start a walk near this figure**. The title screen names the person and distinguishes dated evidence from an inference. Enter to face the figure from the lane. Their location and appearance are reconstructions. Select **Use the north slope entrance** on the title screen to return to the standard starting point.

Select **August 17, 1864** on the title screen or **Why August 17?** while paused to compare the diary entries and photograph captions. The linked collections open in new tabs.

Compare the [covered well](docs/stockade-well-covered.jpg), [open shaft](docs/stockade-well-open.jpg) and [carried pail](docs/stockade-pail.jpg). The [May 23 ration group](docs/stockade-rations.jpg) shows how five men in one diary entry can have different evidence for August 17.

## Start on Windows

Current preview 0.199.0. See the [development log](DEVELOPMENT_LOG.md) for changes.

Double-click **Start Walk.cmd** in the project folder. Keep its window open. If the browser does not open, copy the Local URL printed in that window into Chrome or Edge. Select **Enter the stockade** and allow a few seconds for the first scene. Stop the server with Ctrl+C in that window. Use HTTP to load the modules. Opening index.html directly from Explorer will fail.

Node.js 24 and npm are already installed on the development machine. On another PC, install the Windows x64 MSI for [Node.js 24 LTS](https://nodejs.org/en/download) with the npm option, then reopen PowerShell. The launcher installs dependencies if Vite is missing and rebuilds the walk each time. After pulling an update, stop the old server and reopen the launcher. If the dependency lockfile changed, run `npm.cmd ci` first. To build without starting a browser, run `& ".\Start Walk.cmd" --build-only` in PowerShell.

### Controls

| Action | Input |
|---|---|
| Walk | W A S D |
| Look | Mouse, drag with the left button if the pointer stays visible, or arrow keys |
| Look slowly for precise aiming | Hold Shift while using the arrow keys |
| Inspect a nearby prisoner | Aim the dot at the torso within about four metres and press E |
| Pause, change settings or return to title | P or Esc |
| Toggle audio or fullscreen | M or F |

In **Settings**, **Look sensitivity** adjusts mouse and touch movement together. **Keyboard turn** shows degrees per second. **Ambient volume** shows the saved level while muted. Moving the volume slider above zero enables sound. To bookmark a view, press **P**, choose **Stockade plan** and open the viewpoint in a new tab. Save or copy the link there. It includes your position, direction and scene time. A position blocked by a later reconstruction falls back to the north slope. The plan also shows a north-up map with your location and heading. Choose a landmark for its bearing from north, direction relative to where you’re facing, straight-line distance, historical source and an explanation of what was reconstructed. The ring marks that feature. Select **Covered well** or **Open well** to compare the two reconstructions with accounts by Maile and Shatzel. Select a gate or the nearest deadline rail to compare it with a Library of Congress photograph. Gate and guard locations are estimates.

At entry the first man a little right of center is assigned Ransom Augustus Chadwick's record. Point slightly down and right to see it. The initial lane follows the western wall toward Stockade Branch. Most figures have no documented identity. The 32,500 slots are an estimate of crowded conditions. [Forty-one profiles](DATA_PROVENANCE.md) have date evidence. About 32 metres straight ahead, look down to your right for Henry C. Lull, seated beside the lane. His presence is inferred from testimony. Isaac S. Hawkins remains in the work detail records because cemetery duty makes his location inside uncertain. Select **Prisoner records** on the title screen to search names in either order, browse the 30 printed headings with **Ransom by section**, browse **Ransom by August day** without filling in missing years, filter to **Profiles in the walk**, **May 23 ration group** or **NPS escape table**, choose an evidence category for August 17, or compare the two lists under **All records**. Use **Open biography in Prisoner records** in a named figure’s inspection panel to keep your place in the walk. You can bookmark a biography, name search, grave number or register row. Choose **View row … in context** to read the entries on either side within the same printed section. For a command-line search, query 12,416 Ransom entries, 10,707 unverified Atwater transcription lines and 137 reviewed profile records locally with `node scripts/search.js Gibson`. [Download the complete SQLite database](https://owenkuss.github.io/andersonville-august-1864-public/andersonville.sqlite) for a local copy of the published records. See [research instructions](PRISONER_RESEARCH.md) and the [offline CSV and TSV screening guide](PRISONER_RESEARCH.md#screen-a-park-extract-locally).

[Find prisoner records and request data from the National Park Service](PRISONER_RESEARCH.md).

In **Prisoner records**, choose **Wirz trial index** to browse 158 National Park Service references by name, unit or printed page. Choose [With a biography](https://owenkuss.github.io/andersonville-august-1864-public/records.html#scope=trial&witness=reviewed) or [In the walk](https://owenkuss.github.io/andersonville-august-1864-public/records.html#scope=trial&witness=walk) to narrow the index. For example, [a search for page 233](docs/trial-index.jpg) returns two witnesses. A listing alone does not establish imprisonment. The [lookup guide](PRISONER_RESEARCH.md#search-the-wirz-trial) explains how to check each scan.

### Rebuild or troubleshoot

In this folder, click the File Explorer address bar, type `powershell` and press Enter. Run these commands for a clean setup. Close any existing preview for this project before starting a second one.

```powershell
node --version
npm.cmd ci
npm.cmd test
node scripts/database.js
npm.cmd run build
npm.cmd run preview -- --open
```

Expect all tests to pass, SQLite to report ok and Vite to print a local URL. Node may report experimental SQLite support. The lazy renderer has a bundle size advisory. Neither warning should stop the build. The production output is in dist. Run `npm.cmd run dev` instead for live source editing.

On small high-density screens, Balanced and High render extra pixels for clearer faces and distant figures. Low keeps its smaller rendering budget. **Auto** starts on Balanced. It steps down after two slow seconds and tries a higher setting after seven fast seconds. If that causes a quick slowdown, it waits longer before trying that setting again, up to 42 fast seconds. Show performance displays the current level. Manual choices remain fixed. If motion stutters, try **Settings → Low**. For a steady walking view, choose **Head bob → Off**. The default **Device** option follows changes to your reduced motion preference. A previously enabled **Reduce motion** setting carries over as **Off**. Test a full walk with audio on and off, try both sides of the valley, turn from a nearby figure to a shelter and check that identification clears. Try P, settings and resume. If the browser temporarily loses its graphics context, wait for recovery. The walk stays paused at your previous position. If graphics do not return, use **Reload page** in the interruption dialog, then **Resume walk**. This saves the position and heading for one reload in the same tab. A normal refresh starts over. If graphics remain unavailable, check hardware acceleration in the browser and update graphics drivers. For an error report include the browser version, Windows version, GPU, graphics preset, screenshot, steps and the fps after 15 seconds using **Show performance**. Include the first red developer console line if available. Remove private paths, tabs and credentials.

### Repeat the developer checks

With Chrome and Edge installed normally and the build up to date, run the following in PowerShell. The tests start their own temporary servers.

```powershell
npm.cmd run bench
node scripts/browser.js chrome Balanced
node scripts/browser.js msedge Balanced
node scripts/touch.js
node scripts/route.js
```

For a shorter visual check run `node scripts/route.js --views-only`. The route includes close views of clothing, a shelter, the creek and different resting postures. Screenshots and the local database are in the ignored .cache folder. The [test report](TEST_RESULTS.md) describes measured results and open checks.

## Project files

- [Scope](PROJECT_SPEC.md), [architecture](ARCHITECTURE.md) and [development log](DEVELOPMENT_LOG.md)
- [History](HISTORICAL_SOURCES.md), [record provenance](DATA_PROVENANCE.md) and [asset and license manifest](ASSET_MANIFEST.md)
- [Limitations](KNOWN_LIMITATIONS.md), [roadmap](ROADMAP.md) and [contributing](CONTRIBUTING.md)
- [Windows release and GitHub Pages steps](DEPLOYMENT.md)

## Licensing and release

The [MIT text](LICENSE.proposed.txt) is proposed for original software, pending approval by the owner. The [MIT license](https://choosealicense.com/licenses/mit/) would let others run, copy, change, distribute and sell versions while preserving copyright and license notices. It disclaims warranty and does not require downstream changes to be public or free. This project's own visitor access is intended to stay free. Asset and source terms remain separate. The [public repository](https://github.com/owenkuss/andersonville-august-1864-public) carries tested snapshots starting with v0.110.0. The public preview runs on GitHub Pages. The Windows launcher also works locally.
