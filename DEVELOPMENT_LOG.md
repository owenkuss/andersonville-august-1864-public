# Development log

## Feasibility
Empty Git repository on main. No remote. Windows x64, Intel Core Ultra 7 155U, about 15.4 GiB visible RAM. Node 24.14.1, npm 11.11.0, Git, GitHub CLI, Edge and Chrome available. No Blender or standalone Python installation confirmed. Sandbox DNS blocked outbound npm, external check succeeded. GitHub CLI authentication verified outside sandbox. Built-in generation available for cover artwork. Publication and grant of license deferred.

Chose August 17 after comparing the Library of Congress catalog description for Riddle's photograph with Chadwick's journal. Read NPS landscape reports, prison history and testimony. The digital edition lists 1881 as the original publication of Ransom's account and register. Selected WebGL 2 with local assets.

## December 21, 2026 UTC · Foundations

Established a Node 24 project with pinned npm lockfile. Implemented deterministic world generation, local spatial buckets, partial database and independent tests before building the renderer. Initial import handled only six-column rows with numeric graves. Auditing exclusions recovered 99 Navy rows and one blank-grave civilian. Preserved all 12,416 assertions. SQLite conflict view and browser profile eligibility are separate.

## Enclosure and population

Modeled the NPS wall spans in metres. Preserved conflicting dimensions and date uncertainty in HISTORICAL_SOURCES.md. Generated 4,864 shelters and 32,500 prisoner positions. Added a grid-driven instancing pipeline, animations, proximity inspection, guards, spatial ambience and settings. Six named profiles are staged together for inspection. Faces and actions remain illustrative.

## Visual review and QA

Chrome and Edge tests exposed floating seated figures, uniform folds, rigid head distortion, tree edges and a flat water surface. Lowered ground contact, revised shader transforms, varied cloth and posture, added the synthetic face atlas, improved the distant tree silhouettes and introduced moving silt and uneven banks. Some clipping and repetition remain. Added well and latrine collision. Measured the completed renderer on all presets. See TEST_RESULTS.md for scope.

## Distribution

Prepared a Windows launcher, checked dependency notices, source inventory and relative-base output. Sandbox networking prevented the first preview URL from reaching the browser. A loopback-only preview outside the sandbox loaded successfully. Verified title, entry, drag-to-look, Chadwick's summary, pause and return to title in the in-app browser. No public repository, license grant or deployment. Next work is tracked in ROADMAP.md.

## December 21, 2026 UTC · Preview 0.2.0

Pushed the first preview to a new private GitHub repository on main and verified its GitHub Actions result. Publication and license approval remain separate.

Removed the exponential fog that hid the model radius. Added distant figures, antialiasing, a sky panorama, directional sunlight aligned with the panorama, two layers of trees and an extended slope under them. Broke up repeated timber texture offsets. Made scattered twigs follow the ground, increased shoreline resolution and varied reflections with water depth. Maile's description supports new weeds in the strip beyond the rail. The review route now captures that area and the Low view across Stockade Branch.

Reviewed four more people. Linked Isaac S. Hawkins to a seated slot near the opening lane and verified that the inspection ray resolves his record. Kept Gibson and Maile unresolved and excluded Hanaford. Wrote [instructions for a museum request](PRISONER_RESEARCH.md). The park's current database was unavailable online and no correspondence was sent.

## December 21, 2026 UTC · Preview 0.3.0

Kept the seed, crowd size and seven historical profile assignments. Replaced two base poses with seven postures at three mesh resolutions. Split clothing and movement shaders from geometry. Added curved sleeves, worn hems, varying footwear, different hairlines, jointed hands and simple dishes. Revised blanket supports and added clothing drying at some shelters. The May and June diary references and the limits of applying them to August are in the evidence register.

Walking steps now depend on distance along the route. An inverse mapping of the terrain mesh lets the renderer align feet and the supporting palm with the actual triangles. Reused a contact shadow stamp at the stationary foot locations. The camera and obstacle system retain their original continuous height field.

Fixed a shader compilation failure caught by browser checks, fingers overlapping a raised knee and suspenders disappearing through shirts. Added figure tests and a faster visual check with `node scripts/route.js --views-only`. See TEST_RESULTS.md for performance and remaining limitations.

## Preview 0.4.0

Separated portrait selection from clothing and varied the jaw, hairline, beard, shoulders and shirt wear independently. Recessed eye sockets and added cheek contours to the close mesh. The eight source faces remain fictional. No prisoner records changed.

## Preview 0.5.0

Aligned nearby anonymous pairs, turned seated figures away from likely obstacles, added water carriers and cloth wringing near the branch. These roles are illustrative. No additional population slots or unverified named assignments.

## Preview 0.6.0

Cut 116 shallow hollows into the northern slope under low lean-tos. Built the remaining clay walls from staggered courses and put wooden spoons beside a subset of tin cups. The distribution, depth and household arrangements are illustrative.

## Preview 0.7.0

Aligned irregular wear with the open lanes, varied soil roughness with elevation above the creek and sampled the visible channel bed for the water edge. Added independently moving surface ripples, slightly more light in shadows and a breeze bending weed tips. No scene fog.

## Preview 0.8.0

Reviewed John McElroy, Dorence Atwater and Frank Maddox. Only McElroy received an inferred interior assignment. Added offline name, section and grave lookup across the printed register and reviewed profiles. Preserve competing grave readings and blank fields.

## Preview 0.9.0

Added a pause-only plan in metres with heading, scale and the walker's position. Moved the west platform clear of the gate pen, supported the decks and modeled both pairs of doors per pen. Positions are reconstructions. Archaeological registration is outstanding.

## Preview 0.10.0

Linked the stereo mix to the local creek tangent, nearby groups and anonymous movement. Added alternating footfalls, short cloth and washing sounds, and a faster fade on pause. No dialogue or recorded voices.

## Preview 0.11.0

Tiled terrain and grouped static geometry by position. Packed nearby details into shared buffers, reduced the number of submissions compared with the first tiled prototype and rendered the initial view before starting the performance counter. Updated the screenshots. The same 32,500 slots and 4,864 shelters are generated. The repository remains private.

## Preview 0.12.0

The observer now takes shorter angled steps around stationary torsos. Close passing walkers fade over the final 22 cm of approach without changing their paths. Stationary figures remain visible. Early exit from gaze selection avoids labeling a walker that has faded from view.

## Preview 0.13.0

Replaced the distant rectangular figures with 112 pose, facing and hat projections made from the same geometry and clothing colors used in the foreground. The projection sheet is built locally at startup. No downloads or new image licenses.

## Preview 0.14.0

Auto is the new default for visitors without saved settings. It can reduce render resolution, detail distance and shadows, with a delay before recovering. Added a frame timing reset on resume and pixel limits for ultrawide monitors.

## Preview 0.15.0

Added a soft forage cap with visor, strap and buttons, varied the broad-brimmed hats and modeled shortened trousers. A close-view check exposed a gap at the knee that prompted a longer cloth overlap. All outfits are reconstructions.

## Preview 0.16.0

Added 10,707 indexed OCR readings from the 1866 register to the offline lookup and SQLite database. Added scan links and a reproducible comparison with Ransom's register. Retained the eight existing historical assignments.

## Preview 0.17.0

Added a separate searchable records page. Visitors can follow a grave number across both registers, open an original scan or expand a biography. No search request leaves the browser. The walk keeps its own entry point.

## Preview 0.18.0

Built a continuous irregular beard shell and paired curved eyelids. Each nearby figure has a phase-dependent blink cycle. Reused the fictional face texture for the eyelid and jaw colors. No new likenesses or evidence claims.

## Preview 0.19.0

Calculated both walking knees from the planted and swinging ankles, with one shared hip height. Inclined shoes to local terrain and added a small upper-body weight shift. Hands and the carried vessel follow the torso.

## Preview 0.20.0

Replaced the flat placeholder with a depression in the terrain, damp earth, a rippling surface and a cup on a pole. Marked its approximate position on the pause plan. No trough or later spring house.

## Preview 0.21.0

Moved the woodland back beyond a longer clearing, varied the outer ground, added seeded pine stands and fixed sky sampling at the longitude wrap. Updated the walk screenshots and included the spring on the plan.

## Preview 0.22.0

The stream now shares the panorama, follows the eastward slope, and fades into the bank over a varying depth. Separated stationary sediment from two moving ripple layers. Extended the edges under the terrain after finding exposed sections.

## Preview 0.23.0

Synchronized the sun and renderer so materials use the correct shader after quality changes. Anchored the map on whole texels and faded shadows toward its edge. Updated screenshots after verifying the fix.

## Preview 0.24.0

Each roof and supporting pole now has a simpler distant mesh. Keep shirts and bed rolls close and bring the silhouette transition closer on Low and Reduced. Preserve inspection range and slot count. Tightened the opening geometry checks.

## Preview 0.25.0

Added 32 NPS escape rows as research profiles. Preserved dates of return separately from 17 supported departure dates and flagged the Botton and Bolton pair. The research file now has 46 records. Eight qualify for the walk.

## Preview 0.26.0

Added a collection selector for the eight profiles in the walk and 32 NPS escape records. Browser and command-line lookup now accept full name tokens in either order. The command line includes departure, arrival and outcome.

## Preview 0.27.0

The database builder checks its complete set of eligible IDs, profile citations, foreign keys and SQLite integrity before committing. A failed audit rolls the refresh back.

## Preview 0.28.0

Distant terrain uses a second index buffer with fewer triangles, retaining all boundary vertices. The banks get finer sampling than the slopes. Exact triangles still determine contacts, movement and nearby shading.

## Preview 0.29.0

The last mesh layer now shares a crown for hair and two forms of headwear, uses per-vertex lighting and changes to eight-view silhouettes at a distance based on projection, resolution and quality. All population slots remain represented.

## Preview 0.30.0

Reduced isolated bright pixels on the opposite slope. Each facing and hat combination now has its own image layer. Separate material weights let the GPU average neighbouring samples while preserving each slot’s wardrobe.

## Preview 0.31.0

Replaced the uniform scalp edge with an asymmetric crown and overlapping tapered locks on nearby heads. Shader variation follows head motion and the existing appearance seed. Added a side view to the camera checks.

## Preview 0.32.0

Sampled each original face tile at the cheeks and reused the resulting tone on necks, hands, legs and distant models. Added finer variations for exposed skin. The portraits and skin tones remain illustrative.

## Preview 0.33.0

Added Thomas Hall and Henry A. Harman to existing anonymous positions based on testimony and a memoir. Prescott Tracy is research-only because his exchange occurred before the modeled day. There are 49 profile records, ten assignments and 32,490 anonymous figures.

## Preview 0.34.0

Adjusted the overly deep, broad channel against Tracy’s account, retained the larger muddy bottom and placed irregular cut stumps off the four main crossings. Speed changes gradually toward the water. Wet steps follow bank height.

## Preview 0.35.0

Inspection now skips accessories that the shader hides for the current person. A shared local bounding box reduces triangle tests, and a ground check prevents sight through banks.

## Preview 0.36.0

Keyboard look integrates the time keys are held, even between frames. Added keyboard turn speed and a Shift modifier for precision. Restored focus after closing a subpanel and focused headings for reading.

## Preview 0.37.0

Modeled a broader toe, a raised heel, a sole edge and lacing for shod figures. A separate material treatment adds dust and surface creases. Bare feet retain toe geometry and skin tones. The shoes are representative and cannot be attributed to a particular prisoner.

## Preview 0.38.0

Replaced flat discs and rods with clusters of broken timber, tilted to follow the local bank and partly buried in mud. Wood and stumps are described in Tracy’s account (PT). The precise size and concentration are illustrative. Updated the three scene previews.

## Preview 0.39.0

Paused input, movement and sound on graphics loss. Preserve the scene, position and any open record while the browser restores graphics. The visitor explicitly resumes. Paused scenes redraw after a resize or quality change, and an obsolete graphics preference falls back to Auto.

## Preview 0.40.0

Walkers slow to a stop, turn with two small steps and set off again. Pace varies by figure. Near and distant figures now use the same position, terrain height and facing, including on longer walks. Routes still repeat and turning feet can slip.

## Preview 0.41.0

Added a seeded pattern of partial heels, soles and scuffed rims near the viewer, with stronger relief in damp ground. A new view looking down revealed that steep camera angles bypassed crowd rejection. The renderer now checks the camera’s six planes with room for nearby shadows.

## Preview 0.42.0

Named inspection panels now open the matching reviewed biography in a separate tab. Profile links use stable identifiers. Filters, names and grave comparisons can be bookmarked and revisited with Back and Forward. Search terms stay in the URL fragment.

## Preview 0.43.0

Load the reviewed biographies independently of either burial list. Validate complete row counts, source keys and required fields before displaying a list. An unavailable source is clearly identified and can be retried without losing the current search.

## Preview 0.44.0

Added O. S. Belcher, James Clancy and Jacob D. Brown using their testimony. All three have inferred presence. Brown’s exact arrival field remains empty because he separately described reaching the depot and waiting overnight. Thirteen of 32,500 slots now have reviewed assignments. The original ten placements remain unchanged.

## Preview 0.45.0

The SQLite builder compares each profile’s source IDs, titles and full links with the reviewed data before committing the transaction. Valid foreign keys alone could allow two profiles to exchange citations undetected.

## Preview 0.46.0

Unified the list readers so a partial file or swapped columns fail validation before import or display. Preserve empty Ransom grave cells and duplicate grave readings. Database creation uses the same validated rows throughout the transaction.

## Preview 0.47.0

Modeled the exposed sides and cut ends of the pine stockade. Flat joining faces preserve the continuous enclosure while grain, uneven ends and darkening toward the ground break up the wall. Removed an obsolete camera vector from crowd culling.

## Preview 0.48.0

Separated the ground’s shadow response for direct and indirect light. Soil texture remains visible under shelters. On Low and beyond the shadow map, ground contact marks carry more of the shade. Small stones and sticks now sit on the same triangle surface as the figures.

## Preview 0.49.0

Modeled tension between blanket supports and bindings at the uprights. The cloth at each shelter has varied staining, edge wear, small holes or repairs. Both versions of each roof now meet the upright supports at the same points.

## Preview 0.50.0

A staging pass compares seated knees and shoes with nearby bodies and shelter footprints. It found clearer orientations for 1,959 anonymous figures without moving a seat or rotating an assigned profile. The one-pass estimate left 11 flagged seats at the time they were checked.

## Preview 0.51.0

Added an eighth pose for clothing repair. The left hand steadies a folded garment and the right forearm lifts intermittently from the patch. Limited the staged action to 249 anonymous seated people. McElroy’s chapter XLI describes sewing and the sources of thread. The number, poses and details of the cloth are interpretive.

## Preview 0.52.0

The closest audible anonymous walker within six metres now contributes a spatial footstep when a foot takes weight. Bare feet sound softer. Turning and long frame gaps suppress extra contacts. The observer’s own foot alternation remains independent.

## Preview 0.53.0

Integrated velocity over the actual key interval, including taps that fall between frames. Movement, muddy ground, footfalls and optional head movement use the same distance. Subdivide long frames to keep movement responsive and collision checks close together.

## Preview 0.54.0

Browse the 1881 burial list in source order under any of its 30 headings. Name and grave searches stay within the selected section. Selecting a grave reopens the comparison across both lists. Bookmarks retain the section.

## Preview 0.55.0

Reviewed five more witnesses in the Library of Congress trial scan and clarified Frank Maddox’s testimony. The 57 records now support 15 placements, including inferred stays for Fairbanks and Terrell. The two hospital workers and a prisoner transferred around mid-August remain research only.

## Preview 0.56.0

Gave sparse vegetation behind the rail curved leaves, offset seed heads, dried tips and root shadows. Each clump samples the rendered terrain to match the local slope. The distribution remains an interpretation of Maile, without assigning a species. The interior, stream and gate approaches stay clear.

## Preview 0.57.0

Modelled the low barrier from published recollections of a narrow strip laid over stakes. Boards slope between terrain samples with changes in timber tone, grain, thickness and nail heads. The position and observer limits stay fixed. Added source and uncertainty notes.

## Preview 0.58.0

Added six lengths of the middle stockade to the distant slopes using unhewn pine poles. Their construction is inferred from the timing and dimensions in NPS reports. The exact lengths and locations on this date are unknown. Moved the nearest tree line beyond those works. The outermost stockade and earthworks remain omitted.

## Preview 0.59.0

Varied the cleared slopes with soil, intermittent cover and the remains of felled trees. Projected shade from the actual pine stand into a one-time ground texture and omitted terrain hidden under the enclosure. Added a view from the south looking north and refreshed the four scene images in the README.

## Preview 0.60.0

Separated inspection from walking collisions. The gaze ray can pass through the open end of a blanket shelter. It stops at actual fabric, poles, bedrolls, well boards and the rails over the sinks. Reused the drawn shapes and their placement matrices in a local spatial index.

## Preview 0.61.0

Added an uneven raised cap seam, front pinch in broad hats, cloth fading, sweat-darkening and different reflectance for leather and buttons. Tucked upper locks under the crown. The wear is illustrative, without rank insignia or claims about individual dress.

## Preview 0.62.0

Replaced three rigid cylinders per roll with a compressed, textured blanket, including rolled ends, an outer hem and two dark ties. Lengths fit narrow clay shelters. Both ends follow the rendered slope. Weak ground contact persists when cast shadows are disabled.

## Preview 0.63.0

Added one-degree adjustments for crowded seats that still fail after their neighbors settle. The staged Brown figure faces the walking lane to clear an adjacent seated torso. No seats moved. The solver leaves assigned profiles fixed. Facing direction is illustrative.

## Preview 0.64.0

Read seven more witness accounts in the Library of Congress scan. Kennell, Abner A. Kellogg and Charles T. Williams have intervals spanning the scene day. Added them to existing seats. Hospital work, outside assignments, an approximate mid-August arrival and an 1865 capture keep the other four research only. The record count is 64, with 18 assigned to the walk.

## Preview 0.65.0

The five date filters show what is known about each person’s presence. Visitors can search inside one category and bookmark the result. Hospital service, uncertain dates and exclusions remain outside the walk.

## Preview 0.66.0

Sole pitch now pivots at the terrain sample used by the walking calculation. Each foot inside five metres casts an additional small contact shadow that follows the ground triangles and softens with lift. One reusable buffer handles all visible patches.

## Preview 0.67.0

Added an offline command to screen a future CSV or TSV extract. The report sorts dates for review, identifies repeated references, preserves source line numbers and omits names. It leaves the original file, reviewed database and scene unchanged. Included Windows instructions and the field definitions. No bulk park extract is included.

## Preview 0.68.0

Thinned the swept locks around the temples, kept their movement closer to the head and gave each a local strand coordinate. This helps soften uniform tips against the skin and hats without adding triangles. Angular edges are still visible at close range.

## Preview 0.69.0

Nearby soles now roll across the hillside as well as pitching along it. Toe geometry shares the shoe’s pivot and width so each foot tilts as one piece. Both colour and shadow passes use the same calculation. The fitted plane still approximates uneven patches.

## Preview 0.70.0

Walkers turn in four short steps. Each planted sole stays in place as the body turns. Knees and the contact shadows follow the separate foot positions. Distant figures keep the simpler movement.

## Preview 0.71.0

The braced pose rests on an open palm. Fingers spread against a plane sampled under the hand and the supporting arm blends into that slope. Close seats and palms cast soft contact shadows with the soles in one draw.

## Preview 0.72.0

Grasses and broad leaves beyond the rail now receive the shadows of the wall and guard platforms. Light passes through the blades from either side. Wind displacement follows stem height and feeds the same coordinates into lighting and projection. The clumps keep their previous placement and triangle count.

## Preview 0.73.0

Weed clumps thin separately before their wall segment leaves view. Each preset reserves two metres for movement between visibility updates. Wind movement decreases with plant height so tips disappear with their roots.

## Preview 0.74.0

Broadleaf crowns alternate with narrower pines in irregular groups beyond the clearing. The stockade and tree locations are unchanged. Canopy shadows now follow each crown’s spread, depth and the direction of sunlight. The mixture and shapes are interpretive, guided by N3a.

## Preview 0.75.0

The two banks of Stockade Branch vary independently along a continuous bed. Small changes in width and bank steepness are illustrative. The observer’s eye now follows the actual ground triangles underfoot, including on crossings.

## Preview 0.76.0

Surface ripples and streaks of silt follow the bends of Stockade Branch. The same wave takes longer to travel across the wider middle. Fine waves soften when the camera looks along the creek, reducing distant stripes. Speed and suspended sediment are visual estimates.

## Preview 0.77.0

Cross-checked the records of Frank Maddox and William Henry Jennings with the National Park Service and trial scans. Documented conflicting Library of Congress accounts of Samuel J. Gibson’s birth year and distinguished his embarkation from departure from the prison. No placement changed.

## Preview 0.78.0

Added John Fisher, Lewis Dyer and Archibald Bogle from the Wirz trial and federal records. Each biography links to the relevant scans. Approximate dates remain in the notes. Conflicting units remain unassigned. The 67 profiles still support 18 named figures.

## Preview 0.79.0

Reviewed the NPS study of cemetery work. Isaac S. Hawkins remains searchable under work details and his former figure stays anonymous. Henry C. Lull’s testimony supports an interval assignment in a separate seat. Stable profile IDs now determine all named placements, independent of record order. There are 68 profiles and 18 named figures.

## Preview 0.80.0

Added the 158 National Park Service trial index rows to the offline research tools and SQLite. Search by name, unit or printed page. The index preserves repeated entries, separate page spans and two original readings alongside corrected navigation. It cannot add identities to the walk.

## Preview 0.81.0

Added a Wirz trial search to Prisoner records. Browse 158 references in groups of 25, search by unit or printed page and open the relevant Library of Congress scans. The index stays separate from biographies and burial records. No extra network request is needed to search it.

## Preview 0.82.0

Biographies now match documented name variants and show which spelling matched. Each variant links to a specific source in the browser, command line and SQLite. The first three cover Mardix, Boyle and William C. Jennings. Possible duplicates stay separate.

## Preview 0.83.0

Reviewed A. G. Blair and Charles E. Smith on the pages located through the trial index. Blair’s undated return after escape leaves his position open. Smith’s reported interval supports a separate named figure in the lane. The 70 reviewed profiles now include 19 placed identities.

## Preview 0.84.0

Vary shirt openings, placket lengths, button spacing and suspender fit by figure. Break up dark uninterrupted lines at the chest and taper the two bands together across the lower back. These are illustrative clothing variations. Reuse unused portrait coordinates on the shirt, with no extra vertex attributes or texture samples. Added front and rear close cameras for the same figure.

## Preview 0.85.0

Seal the open ends of both upper arms at all three detail levels. Align the sleeve cross section perpendicular to the upper arm before bending the mesh around the elbow. Check each shoulder edge for two opposing faces in every pose.

## Preview 0.86.0

Replace regular path stones with chipped, partly embedded pebbles. Vary their thickness, tilt and footprint without changing the random sequence that places debris. Use the existing gravel normal texture at a separate scale, blend shading toward worn corners and darken the base. Each stone uses 20 triangles, down from 36.

## Preview 0.87.0

Rebuild the Windows preview on each launch so an old dist folder cannot conceal an update after a pull. Add a build-only switch for unattended verification with the same entry point and stop on build errors before serving files.

## Preview 0.88.0

Replace the outdated preview gallery with five captures of the tested renderer. Include the stockade plan and a phone search by trial page. Document the source build for each set and distinguish the witness index from evidence of imprisonment.

## Preview 0.89.0

Add direct keyboard access to each matching source when a name or grave search spans several lists. Keep the bookmarked query unchanged. Give each pagination button a source name and an accurate count of the next group, with focus on its first new row.

## Preview 0.90.0

Remember how much of each source a reader has opened in the current browser history entry. After comparing a numbered grave, Back restores the original list and places keyboard focus on the selected row when the number still matches. Add a worked keyboard example and clarify the trial search shortcuts in the research guide.

## Preview 0.91.0

Preserve the rear palm contact in the seating solver and check it against obstacles, neighboring legs and other palms. Rotate anonymous seats where possible. Ten anonymous figures use the existing knees-up posture when their original stance cannot fit at any sampled heading. Positions, population and named placements are unchanged.

## Preview 0.92.0

Check the entire five metre path of each walker when fitting seats, including the turn at either end. First protect named placements by trying a small sideways path adjustment around a conflict. Then rotate adjacent anonymous figures as needed. The near and distant models, focus checks and sound continue to share the same movement calculation.

## Preview 0.93.0

Curve the slack fabric between shelter supports, narrow the unsupported ends and vary weave density with the dimensions of the covering. Add a finer parallel stripe on some blankets. Fade stitch detail with distance. Both mesh resolutions now sample the same folds and tint at shared positions.

## Preview 0.94.0

Fit low shelter hems to a plane sampled from the rendered terrain. Lean-tos follow their one ground edge and two-sided coverings average four corners. Retain vertical posts, raised canopy clearances and the ridge midpoint. Use the same fitted matrices for sight, shadow and both render distances. Correct the lighting normals for tilted panels.

## Preview 0.95.0

Build a recessed tin cup with a rolled lip, dark interior, uneven rim and attached handle. Shape the wooden spoon with a concave bowl and a continuous carved handle. Fit each to the rendered ground, avoid the main pole, vary orientation and stamp a small contact shadow. Shapes and placement are illustrative, drawing on JR1.

## Preview 0.96.0

Rest the illustrated clay shelter coverings on the upper courses. Anchor staggered blocks to the same local grade as the roof, chip individual edges and retain a simple distant wall when the close geometry leaves view. Mark the construction details as interpretive in the historical register.

## Preview 0.97.0

Fit paired boards inside the clear shelter opening. Orient them by the four surrounding terrain samples. The upper board now turns in the base plane, both surfaces use weathered wood, and their contact shadow follows the shared position and angle.

## Preview 0.98.0

Test close and middle distance figures against a standing or seated volume swept in the direction of sunlight. Keep a person outside the camera view when their shadow can reach it. Precompute the four sets of bounds once per frame and retain the full mesh ranges for visible figures.

## Preview 0.99.0

Connect the displayed date and pause menu to an evidence panel with direct links to both August 17 accounts and two historical photograph sources. The NPS caption on Document C gives August 16 for a view of the sinks. Keep August 17 on the strength of the dated accounts and describe the photographic evidence as mid-August.

## Preview 0.100.0

Add reviewed records for Warren L. Goss from the Library of Congress photograph catalog and Charles Ferren Hopkins from the NPS packet, his edited account and the Medal of Honor Society. Retain both in the unresolved group. Keep the illustrated population and all 19 named placements unchanged.

## Preview 0.101.0

Use the final seated pose when walking around feet, lower legs and bracing hands. A continuous capsule uses the same contact points as the rig. Prefer the tangent leading away from the contact to avoid alternating between two sideways steps.

## Preview 0.102.0

Orient the wear and repair on each trouser leg around its own knee. Derive the cloth direction from the thigh and shin before animation, keep patches on the front and vary the fabric, shape, angle and hand stitching. Add standing and seated close views to the route.

## Preview 0.103.0

Round the sleeve along an arc tangent to the upper arm and forearm, taper the wrist and darken the inner fold on a flexed elbow. Keep the original mesh budget and shoulder and wrist locations.

## Preview 0.104.0

Distinguish sole and bare foot impressions, mirror the arch with each step and run a second set of prints along both gate approaches. Overlap the two patterns at crossings and bring out the compression on dry lanes. Track positions remain an interpretation of traffic, independent of any named person.

## Preview 0.105.0

Add a keyboard-accessible guide to six features on the paused stockade plan. A ring on the reconstructed map tracks the selected place. Show a bearing, straight-line distance and a link to the historical source. Distinguish approximations from the published descriptions, including differing accounts of the spring.

## Preview 0.106.0

Browse Ransom by the August month and day printed in the burial list. Keep all 2,938 matching rows in register order within each day. Show blank years explicitly. The transcribed Aug 17 group has 110 entries, of which 104 lack an explicit year. The count does not give a daily toll or a list of people in the enclosure.

## Preview 0.107.0

Index all 94 page anchors in the Ransom register. Link every reading in the browser and command line to its electronic edition page, including rows without a grave. Rebuild the page index with the same offline import as the transcription.

## Preview 0.108.0

Add direct links to Ransom rows with up to two neighboring entries on each side. Select by transcription number even when the grave number is missing or repeated. Retain the exact year marks and stop at section boundaries.

## Preview 0.109.0

Check a clear inspection position for every profile assigned to a figure, including the six opening placements and McElroy. Adjust the gaze height for standing torsos. Assert that the identities recovered from the rendered scene match the entire date-qualified list.

## Preview 0.110.0

Refresh the local walk gallery from the complete inspection run, including a close view of the trouser repair. Document two worked register searches, with and without a grave number.

## Preview 0.111.0

Keep private development history and public release commits separate. Check the previous public tag, the ancestry starting at v0.110.0, the release paths and the matching file trees. Retain the same version numbers on both repositories and keep Pages deployment manual.

## Preview 0.112.0

Standing prisoners now shift their weight with pauses and look around at different intervals. Men staged in pairs use smaller turns. The shared pose calculation uses simulation time and the existing per-person seed, leaving stationary feet and documentary assignments unchanged.

## Preview 0.113.0

Keep the sentries planted on their platforms. Turn the head first, follow with the shoulders and pause between changes in direction. Use the same watch timing on the detailed and distant models. The movements are illustrative.

## Preview 0.114.0

Record John L. Maile’s May 23 arrival from page 55 of his memoir. Link the page directly, distinguish his later stay at Florence and retain the unresolved August 17 status. Update the park research questions to ask about corroboration and the missing transfer date.

## Preview 0.115.0

Add Albert Harry Shatzel as a third prisoner with an August 17 diary entry. Record the discrepancy in September departure dates, link four places in the published edition and use an existing seat. Keep the illustrated population at 32,500 with 20 named figures. Add the diary to the date panel.

## Preview 0.116.0

Build a plank deck and closed trap door on one well from the description by Maile. Use terrain samples to bed both rims, add contact shading and retain both collision footprints. The open shaft still uses a dark inset surface. Add fixed views of both wells.

## Preview 0.117.0

Cut through the terrain inside the open well rim. Model irregular earthen walls that darken as the shaft descends. Limit the cutout material to terrain tiles touching this opening. The lower cap closes the geometry in darkness.

## Preview 0.118.0

Add the open and covered wells to the pause map using coordinates from the current scene. Link Maile and Shatzel and distinguish the locations in the reconstruction from the documentary evidence.

## Preview 0.119.0

Give carriers a curled grip and move the arm and pail together to clear the knee. Submit pail geometry only for carriers. Keep the same walking paths and inspection distances.

## Preview 0.120.0

Roll the pail rim over a deeper interior and add metal wear and a base seam. A small swing follows the stride and pivots at the hand. The form and finish are interpretive.

## Preview 0.121.0

Cull groups of shelter details and distant substitutes outside the field of view. Bound both shapes after placement and leave room for movement, turns and nearby shadow casters. Refresh on projection changes.

## Preview 0.122.0

Give the two woodland forms separate silhouettes with tapering twigs and overlapping leaf clusters. Shade the interior of each crown without adding triangles or a separate material.

## Preview 0.123.0

Add Charles B. Chapin as an inferred presence based on two entries in Shatzel’s diary. Retain the unknown rank, age and movement dates. Update the research guide to distinguish the three direct accounts from the eighteen inferences.

## Preview 0.124.0

Make the May 23 ration group searchable from its five biographies. Record Naramore, Badger and McCune without assigning them a place on August 17. Preserve the unresolved Badger name and death month.

## Preview 0.125.0

Use a shared breeze for the grass and treetops. Let branch tips move with the gusts while keeping their attachment points fixed. Time follows the walk so pausing also holds the foliage.

## Preview 0.126.0

Thicken distant trunks just below the crowns. Attach five visible lower limbs to each tree, with tapered wood terminating inside its own foliage. Share the existing trunk draw call.

## Preview 0.127.0

Scatter clusters of grass over the clearing beyond the prison walls. Sample the color of the external ground and fit each clump to the slope of the rendered triangle. Leave both gate approaches and the creek corridor clear.

## Preview 0.128.0

Refresh the public preview with captures from the v0.127.0 walk, the two wells, the pail and the May ration group. Correct the asset register and check local preview images and the current version in the test suite.

## Preview 0.129.0

Publish the tested browser preview from the separate public main branch. Check both entry points and all three bundled third-party notices before upload. Keep the private repository and pull requests verification-only. Add direct links for the walk and prisoner records.

## Preview 0.130.0

Keep the entrance, content advisory and links visible together on short browser panels. Add coverage for three compact viewports and a repeatable production walkthrough against the deployed Pages site.

## Preview 0.131.0

Add touchscreen walking with a variable-speed pad, independent swipe look, tap inspection and a pause button. Use the same motion and collision solver as the keyboard. Clear pointer ownership on cancellation or interruption.

## Preview 0.132.0

Provide six captioned views of the reconstruction on a separate static page. Offer it and the records index if WebGL 2 is unavailable or the scene cannot start. Keep the screenshots out of the interactive startup path.

## Preview 0.133.0

Choose prop detail using actual transformed bounds. Keep the near clay courses, small utensils, ties and bedding around the observer, with simpler wall forms beyond that range. Preserve the shadow margin and distant shelters.

## Preview 0.134.0

Add irregular heel scuffs and compressed dust to the travelled lanes and gate approaches. Use the existing ground texture’s spare channel, retain the original tread positions and soften the bright dust response on wet banks.

## Preview 0.135.0

Follow the shoulder, elbow and wrist with cloth coordinates shared across the moving sleeve rings. Vary the seams, crease shadows and dirt on rolled and full cuffs while leaving the bare arms and triangle counts intact. Add two close views to the renderer checks.

## Preview 0.136.0

Compare the photograph catalog with the 1873 account by Warren Lee Goss. Mark his presence as inferred, preserve the gap for escape and recapture in the note and leave the departure day unknown. Use an existing seated figure so the population and earlier assignments stay fixed.

## Preview 0.137.0

Reshape the shared foot surface for barefoot figures so the toe meshes remain visible. Mirror the arches, taper the toes toward the outside and rotate the altered shape about the same ankle on slopes. Keep the complete silhouette at middle distances.

## Preview 0.138.0

Project the cut stumps and secondary palisade onto the exterior terrain using the direction of the scene light. Mix dry and green patches beyond the wall while preserving the gate corridors. Reuse existing geometry and the ground map.

## Preview 0.139.0

Move slack blanket panels with the same breeze as plants and tree branches. Keep beams, posts and lower edges fixed at both detail levels. Project the moving fabric, frayed edges and tears into the directional shadow map.

## Preview 0.140.0

Start all nine scene texture downloads together, overlap them with population generation and report progress at the entrance. Dispose of the renderer after a failed load, ignore stale completions and apply any quality change made during loading.

## Preview 0.141.0

Add optional offline comparison of supplied CSV and TSV names with reviewed biographies. Use only complete documented readings, flag date agreements and conflicts by field name, and leave every assignment unchanged. Index the full name from the title page of the Goss memoir.

## Preview 0.142.0

Browse the reviewed prisoner profiles by service unit. Keep unmatched readings and unknown units separate. Let visitors follow a comparison link from a biography and preserve the selected unit and surname in a bookmark.

## Preview 0.143.0

Vary the cut at the back and sides of the head. Bring shorter hair in towards the neck. Tuck projecting locks under headwear while the hair and skull share the same fit at the temples.

## Preview 0.144.0

Refresh the gallery from the 0.143.0 renderer, including the grass beyond the deadline, wet ground and carried pail. Add clothing and mending close-ups. Each view has a bookmark and the smaller frames can expand across the desktop grid without JavaScript.

## Preview 0.145.0

Extend moving contact shadows from five to eight metres and let them fade smoothly through the middle distance. Narrow the sun shadow filter and reduce the bias to keep projected shadows closer to soles on the slope.

## Preview 0.146.0

Make an Atwater reading linkable by scan and OCR line. Display nearby indexed entries on that scan only, mark gaps as possible and keep the link to the original image alongside each reading.

## Preview 0.147.0

Vary the individual shoots across four grass and four broadleaf shapes. Taper leaves at their stems, vary the dry and green patches along the wall and stagger their response to wind. Keep the same geometry count per clump and the existing boundaries.

## Preview 0.148.0

Open the walk from a reviewed biography and begin on the lane facing the represented person. Show the evidence category and reconstruction caveat before entry. Share the camera placement code with the inspection test, keep the usual start for unknown and unassigned names and preserve the standard entry link.

## Preview 0.149.0

Adjust the lower shirt contour and replace sharp repeated points with softer folds. Add stitching, side seams and slight movement to loose hems in the same coordinates as the garment. Correct the gallery capture version in the asset manifest.

## Preview 0.150.0

Offer the regular north slope entrance from a linked biography. Time the control hints from entry even when the crowd animation starts a few seconds into its cycle. Check every biography against the available camera positions and test the alternate entrance on a phone viewport.

## Preview 0.151.0

Recover the observer’s position, viewing direction and animation time after a manual reload from the graphics interruption dialog. Discard invalid coordinates and positions that are now obstructed. Clear the saved view after successful entry.

## Preview 0.152.0

Preserve short trousers, shirt sleeves and bare feet across the valley. Keep the original 192 projected views and add four filtered material weights that follow each person’s existing clothing selection.

## Preview 0.153.0

Review the testimony of Thomas C. Alcoke, Samuel D. Brown and Joseph Adler against the printed pages and the park index. Add six scan links and preserve uncertain dates. None of these three records changes the population in the walk.

## Preview 0.154.0

Link 26 reviewed biographies to their specific entries in the National Park Service witness index. Show the name difference for Brown and unit discrepancy for Williams alongside the original transcription. Check each link against the printed testimony range.

## Preview 0.155.0

Close the visible ankle gap in the last ring of 3D people before the crowd switches to projected figures. Add six triangles per foot, carry the existing stride through to the toes and retain the person’s shoe or skin colour.

## Preview 0.156.0

Let the creek bed show through shallow water at the banks and vary the depth effect with the viewing angle. Add shorter ripples along the main current and filter them with distance. Check moving and repeated water samples with a fixed camera.

## Preview 0.157.0

Increase rendering resolution on narrow, high-density screens at Balanced and High. Preserve the desktop and fallback limits. Exercise rotation, graphics changes and entry from a biography with emulated touch at 2.5 device pixels per CSS pixel.

## Preview 0.158.0

Added William Crouse from his trial account and linked the park index. His reported stay spans August 17. The biography distinguishes that interval from his trips outside the gate and a precise position. Reused an existing anonymous seat on the walking lane.

## Preview 0.159.0

Kept stockade grain between the photographed plank seams and nail heads, with matched normal detail and varied repeat lengths. Added darker soil contact and uneven staining at the base of each timber. The rail retains its own finish. No change to geometry or external assets.

## Preview 0.160.0

Settings now shows saved look sensitivity and ambient volume. The same control governs touch and mouse rotation. Muting preserves the saved percentage, with a separate indication for zero volume and a spoken status for the volume slider.

## Preview 0.161.0

Added trial profiles for L. S. Pond and John W. Case with links to the corresponding park rows. Pond’s June arrival and fall departure support an interval assignment in an existing seat. Case’s estimated arrival stays unresolved. Kept estimated dates out of exact fields and corrected the anonymous figure count.

## Preview 0.162.0

Refreshed nine documentation captures from the v0.161.0 walk. Linked every gallery caption to a source, including Maile on the rail, McElroy on sewing supplies and Riddle’s photograph of the south end. No external downloads are required until visitors choose a source.

## Preview 0.163.0

Added shareable filters for trial references linked to a biography and the narrower set linked to a figure in the walk. Only explicitly reviewed row matches qualify. Name, unit and page queries search within the selected group.

## Preview 0.164.0

Auto keeps the two-second response to poor performance. If a newly restored preset is too slow within five sampling windows, the next retry requires a longer fast period for that preset only. The wait doubles from seven seconds to a maximum of 42. A stable recovery or a manual choice clears the penalty.

## Preview 0.165.0

The grass strip now keeps the same pattern of dried straw and greener pockets on the ground as on the stems. This preserves colour variation when individual blades fade out. The colour field uses the existing placement mask and adds no geometry or texture loads.

Fixed the v0.164.0 dependency lock regression. The application and @oxc-project/types shared version 0.163.0, and a global replacement changed both. Restored all dependency entries from v0.163.0 and changed only the root versions. Verify future releases with an isolated npm ci.

## Preview 0.166.0

Centralized the record search controls so that opening a biography hides the trial filter too. On the public site, fragment navigation changed the URL before the record list. Wait for the new scope and verify the ration group through browser Back and Forward as well as the direct link.

## Preview 0.167.0

Added uneven darkening and reduced roughness where shirts gather moisture around the collar, back and arms. Stains vary by figure and stay with the cloth through seated and walking poses. Added a soft contact shadow under the chin. No change to identity assignments or geometry.

## Preview 0.168.0

Shaped the uprights and crosspieces of blanket shelters with a bowed shaft, a knot, coarse cuts and brighter exposed ends. Limited each stick to one strip of wood grain. The far version retains six triangles. Geometry is illustrative.

## Preview 0.169.0

Linked four more witnesses to reviewed biographies. Sidney Smith and Thomas H. Horne have interval evidence for the walk. John L. Younker and James P. Stone remain in the research records because of cemetery and bakery work. The printed page shared by the two accounts has one source key.

## Preview 0.170.0

Added wind-driven high clouds sampled on a horizontal plane in world space. The same density, clock and sky evaluation drive reflections in Stockade Branch. The horizon, sun direction and terrain contrast remain unchanged. No fog or external download.

## Preview 0.171.0

Added a release command that validates the next tag and changes the two package roots and README marker. Tests cover the v0.164.0 dependency collision and reject stale or skipped releases. Updated the Windows release instructions.

## Preview 0.172.0

Added shareable viewpoints on the paused stockade plan. A versioned URL fragment holds the camera and time with no profile, audio or personal settings. Entry validates bounds and tests collisions against the current world. A blocked position returns to the standard entrance. Interrupted-session recovery takes precedence.

## Preview 0.173.0

The eight gallery captions now have a link to begin the walk at the corresponding position. Tested all coordinates against the world and refreshed the images from the v0.170.0 route. The gallery remains readable without JavaScript and suppresses these links when scripting is disabled.

## Preview 0.174.0

Added resting periods and independent glances for seated figures in both 3D ranges. A bowed head moves less against the supporting hand. Men holding a dish look lower. Left handwork, walking, posture placement and foot contacts unchanged.

## Preview 0.175.0

Updated the surface normals on faces, hair and headwear when figures turn or bow. The lighting and shadow bias now follow the rotated head instead of staying in the original pose. Also carried the rotations to seated figures and sentries in the last 3D ring.

## Preview 0.176.0

Added a dented half-canteen dish based on Ransom’s May account, using a surviving Army canteen as a scale reference. Replaced a subset of cups in roomy shelters and matched the contact mark to the wider base. Added a route view for visual review.

## Preview 0.177.0

Made the title follow viewpoint links pasted into the same tab and browser Back. Changing the address during a walk changes only the next entrance, never the observer’s current position. Added a browser regression covering an invalid fragment, Back, and a return to title.

## Preview 0.178.0

Linked Patrick Bradley, George Conway, Charles E. Tibbles and John H. Goldsmith to the NPS witness index and the trial scans. Bradley and Conway have interval evidence. Burial duty and a later arrival keep Tibbles and Goldsmith out of the walk. Reused two existing seats and kept the total at 32,500.

## Preview 0.179.0

Added the reviewed witness links to the offline SQLite database. The build now compares each printed name, page range, navigation range and profile link with the source index. A query shows how to keep two similar names separate.

## Preview 0.180.0

Added soft shadows between neighboring treetops beyond the stockade. Each spray samples nearby crown shapes along the scene’s sunlight direction when the forest is built. This preserves the existing mesh and adds no per-frame shadow pass.

## Preview 0.181.0

Enabled moving shadows from grasses and broadleaf weeds along the rail. The depth shader uses the same breeze, rooted stems and blade variation as the visible leaves. Added a second moving performance route along the western wall with --rail.

## Preview 0.182.0

Added the selected landmark’s direction relative to the paused observer, while retaining compass bearings and straight-line distance. Shortest turns wrap through north. The walk itself stays free of navigation prompts.

## Preview 0.183.0

Made the 158 NPS witness index entries directly addressable by row. Biographies now open the exact entry in context, with up to two neighbors on either side, a focused selection and the original name ready for comparison. Invalid row numbers produce a clear message.

## Preview 0.184.0

Replaced cylindrical palms and straight fingers on nearby figures with a flatter palm, shaped thumb and continuous bends at the finger joints. Kept the load-bearing palm and the grip around the pail handle separate. Reused the wrist frames for both sides.

## Preview 0.185.0

Gave the webbing on existing suspenders a worn edge, woven ribs and local contact shade. Blended the front and back strap paths at the shoulder. Added small adjustment frames to some pairs using a separate 1865 NPS archaeology report as a period comparison. The form and distribution are interpretive.

## Preview 0.186.0

Reviewed four more NPS index entries against printed trial testimony. Kept Robert Tate and Samuel J. M. Andrews in work or hospital records and William B. Francis outside the August 17 population. Assigned George W. Gray to one existing seat by interval inference and left his disputed departure date blank.

## Preview 0.187.0

Refreshed all eight gallery views from the verified v0.186.0 route and added two close-ups with historical comparisons. The half-canteen dish and suspenders open at their exact viewpoints in the walk. The text and all ten images remain accessible without JavaScript or WebGL.

## Preview 0.188.0

Added small pieces of floating wood to Stockade Branch. They follow the water level, travel downstream with the existing surface flow and slow in wider water. The simulation computes positions from scene time so pauses and shared views remain repeatable.

## Preview 0.189.0

Replaced the saved Reduce motion checkbox with a Head bob setting that follows device changes by default. Explicit On and Off choices persist across visits. Older saved reductions keep the camera steady, and the menu shows the effective device setting.

## Preview 0.190.0

Added exact NPS witness row lookup to the offline command. Displayed the linked profile and evidence category alongside ordinary search results, and the reviewed note and direct public link for a single row. Printed page numbers retain their existing search behavior.

## Preview 0.191.0

Fitted the drying shirt to its crossbar and connected both free panels to the shelter breeze. Rotated the visible surface, its normals and its shadow with the same bend while keeping the fold on the pole. Added a fixed view beside the shelter for inspection.

## Preview 0.192.0

Verified Samuel J. Gibson’s handwritten August 17 entry in the Library of Congress diary. Promoted his existing profile from interval evidence to a dated entry. Included the September 11 transport account without asserting an exact departure day. Updated the date panel, records and research notes.

## Preview 0.193.0

Linked the August 17 photographs of ration distribution and the deadline from the paused plan. The main-gate caption is shared by both gates and the rail comparison identifies the later print. Restored the browser check for the actual rail bearing.

## Preview 0.194.0

Made the light on shelter blankets follow their moving folds. Precomputed the changing normals for each of eight roofs at both detail levels, sharing the original movement between the visible surface and shadow. No extra triangles or per-frame mesh rebuilds.

## Preview 0.195.0

Let paired anonymous figures sometimes turn toward each other at the height and direction of the other face. Each man looks away and back independently. Distant meshes now follow the same standing head angles. Added a fixed view of a pair and checks for continuous movement and exact replay.

## Preview 0.196.0

Screened all 158 park index rows as a batch. Linked 86 appearances to 84 distinct profiles and added context for the other 72. Kept both appearances of Crandall and Kellogg, the separately headed testimony of Martin E. Hogan and the park’s original spellings. Added 42 biographies with printed page links, including 12 new interval assignments. All 32,500 positions are retained.

## Preview 0.197.0

Added one offline SQLite download to the published records page. The production build creates a fresh database in memory, checks all tables and reopens the finished file. Added release metadata, notes for unlinked trial references and counts from both transcriptions by grave number.

## Preview 0.198.0

Replaced the fixed highlights on distant figures with sunlight that follows their heading and the same sun as the last 3D ring. Interpolated the surface normals and garment shading across each triangle and preserved partial coverage through all mip levels.

## Preview 0.199.0

Added a complete comparison of the two burial transcriptions. Grouped 12,164 distinct numbers by coverage and repetition. Searching a spelling in either list keeps every reading on that number. Added bookmarkable filters, return focus and an explicit unavailable state when either source fails.

## Preview 0.200.0

Showed the Ransom entry and Atwater reading in parallel columns, stacking them on small screens. Included the recorded date fields, unit and section. Missing readings are labeled explicitly.

## Preview 0.201.0

Replaced the placeholder public commit identity with the publishing GitHub account’s noreply address. Both author and committer addresses are checked before publication. Preserved the separate repository histories and all prior tags.
