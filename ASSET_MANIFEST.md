# Asset manifest and attribution

All runtime files are local. The viewer contacts external sites only when a visitor follows a source link. No paid assets, advertising, tracking scripts or recorded dialogue.

| Path or producer | Source and terms | Use |
|---|---|---|
| docs/stockade-*.jpg and docs/trial-index.jpg | Screenshots from the renderer and records interface using the assets below, produced by scripts/route.js and scripts/browser.js | Documentation and eight still views on the separate views page. |
| src/assets/stockade.jpg | Original generated artwork for this project, OpenAI image generation. JPEG quality 94. | Entrance interpretation only. Neither an archival photograph nor a screenshot of the real-time scene. |
| src/assets/faces.jpg | Original generated atlas of eight fictional adult faces. JPEG quality 93. | Facial color on 3D meshes. Reused across the crowd. No historical likeness. Review the applicable output terms before release. |
| src/assets/forest.webp | Original transparent woodland panorama generated for the project with OpenAI image generation. Encoded as WebP. | Two staggered layers wrap around the exterior. The nearer pines and broadleaf shapes use original code and one procedural foliage texture in `src/woodland.js`. Species and tree positions are illustrative. |
| src/assets/sky.png | [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky), Greg Zaal and Jarod Guest, CC0. | Upper hemisphere of the 2K HDR, packed into log RGB. The light follows the apparent sun. The photograph is a lighting reference only. |
| src/assets/gravelly_sand_* | [Gravelly Sand](https://polyhaven.com/a/gravelly_sand), Dario Barresi, CC0 | Ground and shader detail |
| src/assets/weathered_planks_* | [Weathered Planks](https://polyhaven.com/a/weathered_planks), Dario Barresi and Dimitrios Savva, CC0 | Hewn timbers, gate, supports, rail |
| src/assets/hessian_230_* | [Hessian 230](https://polyhaven.com/a/hessian_230), Rico Cilliers and colormass, CC0 | Blanket surface approximation. No claim all shelters were jute. |
| @fontsource/eb-garamond | [EB Garamond](https://github.com/octaviopardo/EBGaramond12), SIL OFL 1.1, [notice](public/licenses/EB-Garamond.txt) | Latin regular and italic |
| @fontsource/source-sans-3 | [Source Sans 3](https://github.com/adobe-fonts/source-sans), SIL OFL 1.1, [notice](public/licenses/Source-Sans-3.txt) | Latin regular and semibold |
| three | [Three.js](https://github.com/mrdoob/three.js), MIT, [notice](public/licenses/Three.txt) | Runtime renderer |
| src/*.js, index.html and public/star.svg | Original geometry including postures, garments and dishes, shaders, grass and weeds, UI icons, audio graphs | Software license proposed separately |
| data/ | Factual transcriptions and paraphrased research. See [provenance](DATA_PROVENANCE.md). | No rights asserted over public-domain historical facts. Archive photographs and diary page images are references only. |

[Poly Haven asset license](https://polyhaven.com/license). Each material has a 1K JPEG diffuse and OpenGL normal map. Original download pattern is `https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{id}/{id}_{map}_1k.jpg`, with map equal to `diff` or `nor_gl`. Only asset files are bundled. Material tinting, grime and scale adjustments happen in the renderer. Preserve font and renderer license files in dist/licenses. Vite, Prettier and Playwright Core are development tools. See package-lock.json for resolved versions and integrity values.

To reproduce the bundled sky, download the [source HDR](https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/kloofendal_48d_partly_cloudy_puresky_2k.hdr) as `.cache/summer-sky.hdr` and run `node scripts/sky.js` from the project root with Node 24. The normal build uses the checked-in PNG.

The project owner has not yet finalized licensing of original work. Do not describe the generated art as an authenticated view. Review [OpenAI terms](https://openai.com/policies/terms-of-use/) for the account used. No exclusivity of generated images is asserted.

The distant crowd sheet is generated in memory from the project's own 3D meshes in `src/silhouettes.js`. It has no additional external source.

[Atwater, 1866](https://www.loc.gov/item/01003304/), New York, Tribune Association. Public domain according to the Library's catalog. Credit Line · Library of Congress. Only indexed, unverified fields from the page-level transcription are included. See [data provenance](DATA_PROVENANCE.md#atwater-comparison).

The opening view, branch, marsh, rail, two wells, cap, mending scene and pail in `docs/` are v0.161.0 Chrome captures at 1280 × 720 on Balanced. Clothing and knee repair are earlier detail studies. The stockade plan comes from the v0.118.0 Chrome walkthrough and the ration group from v0.124.0. The trial index comes from v0.87.0. The wood fragments on the banks are original procedural meshes using the existing plank material.

The near soil marks are generated in memory from geometric heel and sole shapes. They are a static interpretation of foot traffic, independent of individual figures.
