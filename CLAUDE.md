# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This repository contains the Weaver-Yuwono family website with two pages:

## Communication Preferences

**Be concise.** Short status updates over verbose summaries. No markdown documentation files unless explicitly requested.

### Documentation Hygiene

**Clean up temporary documentation at the end of exercises.**

- Delete plans, tests, and other temporary `.md` files when work is complete
- When marking a plan "done" or completing a test, remove the documentation created along the way
- Don't create detailed summaries upon completion unless they provide information not already in the code or elsewhere
- Resist the urge to document what the code already shows clearly

## Pages

1. **Landing** (`/index.html`): portraits and links for Stanton and Matt, then the two houses on green. `styles.css` is self-contained (Bulfinch tokens and arch parts copied from
   `projects/hub.css`); `landing.js` moves the light. Its resting light and arch shape match `projects/hub.js`, so keep those in step; the motion differs (see "Landing motion"). Portraits are cutouts and cast no shadow of their own; only the arches do (Matt, Dec 2026);
   `--k`, `--cx` and `--hair` on each `.ld-who` place them by hairline, so measure those again for a new photo. Design: Matt, Dec 2026.
2. **Projects page, Personal tab** (`/projects/`): written from `projects/projects-data.js` by `tools/projects-page/build.mjs`; see "Projects page" below.
   The Professional tab is the separate `matt-portfolio` repository (work.weaver-yuwono.com).
3. **Case pages** (`/projects/<slug>/`): rendered from `projects/projects-data.js` by `projects/case/case.js`.

### Landing motion and page transitions (Matt chose full choreography, Dec 2026)

- **Arrival:** a script in `index.html`'s head adds `dawn` and `staged` to `<html>` before the first paint; `landing.js` adds `rise` once the typeface and portraits are ready,
  and `in` as things scroll into view. Hidden starting states exist only under those classes, and a 3 s timer clears them, so the page still shows if a script fails.
  Skipped when arriving through a page transition or with Back.
- **Rules:** the light passes before the portraits appear, so shade never crosses a face. The three copies of the name animate together. One light direction, no bounce (`--arrive`).
- **Between pages:** `transitions.css` and `transitions.js` (cross-document view transitions) load on the landing page, the Projects page and the two house pages. A page opens through
  an arch and closes back into it; Rome's photo grows into its opening picture. A new page needs both files in its head, and `blocking="render"` on any script that builds it.
  Browsers without support follow the link as usual. The Projects page has no entrance animations.
- **Checking:** record frames of the arrival, both scrolls and each transition forward and Back at 1280 and 375 px, and compare the settled page with the previous version.

Every public page loads `/analytics.js` (GA4; events are logged to the console instead of sent off the live domain).
Add `<script src="/analytics.js" defer></script>` to each new page's head, but not to iframe-only demo files.

Static HTML/CSS/JS: no build step, no CDN design system. GitHub: https://github.com/mwyuwono/Weaver-Yuwono-Home-Page.
The working copy lives on Google Drive, where git is slow (`git diff`/`merge` can exceed 120 s): use long timeouts.
Preview locally with `python3 -m http.server 8765` from the repo root; in the Claude app, use `preview_start` with
`static` (port 8765, which `render.sh` also needs).

## Adding a case page

Hold every new project to the standard set by Andover Trask (Nov 2026):

- **Save facts, then write.** Before drafting or rewriting copy, follow `Tasks/Weaver-Yuwono Website/WRITING_STANDARD.txt`
  in the Bullfinch Drive folder (that private folder keeps its old spelling). Save every project fact Matt supplies to that task's
  `Evidence/Notes/<project>-project-facts.txt` in the same turn, and read that record and the documented sources (Drive files, CAD, Matt's photo albums)
  before asking him anything; ask only when they conflict or are silent.
  Fact records stay in Bulfinch, never in this public repo.
- **Evidence first.** Inventory the Drive sources and public coverage before writing. Every fact needs a source
  (a Drive file, press, or Matt's word). When sources conflict (dates, names, sale wording), ask Matt rather than
  choosing. Never infer product names, materials or credits from how something looks. Present as Matt's
  only what he designed; leave out partner graphics. Copy is first person and restrained; Matt approves it.
  Field measurements and photos outrank sheet dimensions for existing conditions; record the conflict.
- **A portfolio story, not a bio.** Open with the strongest true hook (origin and result). Then, as the material
  allows: the signature piece, the full range, the design process (drawings beside finished work), the brand,
  how it was made, reach (partners, press, impact), and a closing reflection naming concrete skills and successes.
  Lead with what made the work premium (for example, selling direct to customers); retailer or wholesale programmes
  go later or not at all. Matt judges positioning.
- **Sections and elevations.** Cut perpendicular to a ridge so roofs read pitched, and check the view direction against
  the sheets and photos (looking east, north is on the left). Label in sentence case in a serif close to the site's,
  legible at 750 px wide.
- **Headings must match the content** (not "The collection" over six of ten-plus products).
- **Critique before showing.** Review the page at 1280 and 375 px as a hiring reviewer would: what is missing, what
  weakens it, whether Matt's own design work is visible. Fix it or report it.
- **The portfolio shows capability, not just the final state.** Keep earlier studies that demonstrate design or drawing
  skill, and label their stage once per group. When a design changes, check text, alt text and the current plan against
  it. Remove an artifact only if it exposes private details, misleads even when labeled, or Matt asks. Before
  recommending removal, say what work would be lost and offer a labeled alternative.
- **Search public drawings' text** for street names, not only title blocks.
- **After a push,** confirm the changed text on the live site; a new asset can appear before other files update.
- **Cut clutter.** Caption an image only when the caption adds something the image and text don't (a press source and date,
  a disclosure). No decorative dividers. Photo credits go in one closing line.
- **Review rounds:** for a new case page, render the full page at 1280 px to a PDF in `.claude/preview/` and open it in
  Preview; Matt annotates there and you read the notes back with pypdf. For a change to an existing page, send the changed
  section at 1280 and 375 px as images instead. Don't ask him to mark up screenshots.
- **Motion on the Projects page:** show the user's action, then its result; carry one element through the change; loop only in view and rest on a
  finished frame. Judge supplied layers over the intended backdrop against the reference, including alpha edges, shadows and color. Check the actual
  page at 1280 and 375 px. If loopback is blocked, fulfill a virtual local origin from the checkout through Playwright request interception.
- **Flag low-resolution images** (narrower than the width they're shown at) rather than using them silently.
- **Project-specific styling** goes in `projects/<slug>/<slug>.css`, loaded only by that shell and scoped to
  `[data-project="<slug>"]`. Leave `case.css` alone so the other case pages are unaffected.
- **Exports:** rasterize Illustrator `.ai` files with Ghostscript (`gs -sDEVICE=png16m -r300`; `sips` can't read
  them) and PSDs with `magick 'file.psd[0]' -background white -alpha remove`. Product cutouts share one frame
  (960×1409 on white) so the grids line up.
  Cut subjects out with `tools/cutout/fgmask.swift` (macOS Vision foreground mask). In zsh write `"${f}[0]"`, since
  `"$f[0]"` indexes the string. Convert supplied PNG photos to WebP. Strip metadata from every exported photo
  (`magick … -strip`): phone photos carry GPS coordinates.
- **AI-edited images.** Fix an approved image with a tight-mask edit and composite back only the masked patch, blended
  2–3 px at the mask edge (wider fades ghost, because the model shifts unmasked pixels too). Never regenerate or extend
  the whole frame: it distorts everything else. Chimneys in renderings must clear the roof. Don't add AI disclosures
  to captions; Matt adds them himself where needed.

## Deploying (Vercel): few, small deployments

Vercel team `weaver-yuwono` is on Hobby: 10 GB of Deployment Storage shared by every project. Each deployment stores
the whole committed tree (about 35 MB here, Dec 2026) from creation until about 30 days after it is deleted
(retention is 7 days), so storage ≈ deploys per month × 1.25 × tree size. Deleting deployments gives no quick relief;
deploying less often and smaller does. When the `vercel-deployment-guardrails` skill is available, invoke it before any Vercel work.

- **A push to `main` is a production deploy; nothing else deploys.** `git.deploymentEnabled` in `vercel.json`
  (`"**": false, "main": true`) and the project's Preview Branch Tracking (off) both block every other branch,
  including cloud `claude/*` branches. Keep both.
- **Pushes that change only `*.md` or `tools/` skip the build** (`ignoreCommand` in `vercel.json`; it shows as a
  canceled deployment and stores almost nothing). Keep repo-only material in those paths or extend the exclusions.
- **One push per finished change.** Batch commits and preview locally instead of pushing to look. Push only when Matt
  approves that push. Work done on a branch is merged into `main` and pushed once. Fetch first: other workspaces push to
  `main` too; rebase unpushed local commits onto `origin/main`, never force-push.
- **Never run `vercel --prod` or `vercel deploy`.** The project is Git-linked, so either duplicates the Git deployment.
  The installed CLI (v48) has no `vercel api` subcommand and parses `vercel api …` as a deploy. When the Vercel MCP
  lacks an operation (for example domain redirects or project settings), make it in the dashboard with Matt's OK.
- **Every committed byte is stored with every deployment.** `.vercelignore` only hides files from the public site; it
  does not reduce storage. Before committing media, confirm a page references it, export it at the sizes actually
  served, compress PDFs, and delete the files it replaces in the same commit. Do not commit videos, QA screenshots,
  unused renders, working/source files (PSD, CAD, raw scans) or build intermediates. Only the built 3D model in
  `projects/connecticut-cottage/model/` ships; its `tools/cottage-3d` source stays small.
- **Size check:** `git ls-files -z | xargs -0 du -ck | tail -1`. If the tree passes about 60 MB, move
  `projects/assets/images/` and `projects/assets/pdfs/` (most of the bytes) to the object store rather than growing the repo.
- **Vector sheets are committed gzipped** (`sheets/*.svg.gz`, made with `gzip -9n`; Dec 2026, 64 MB to about 35 MB). `case.js` unpacks one
  when the viewer opens it and falls back to the `.jpg`. Never commit the plain `.svg`; edit with `gunzip -k`, then compress again.
- **Browser caching:** `vercel.json` caches `projects/assets/` and `landing-assets/` for a day; the hashed files in
  `model/assets/` are immutable. Give a replacement asset a new filename, or returning visitors see the old one for up to a day.
- **Domain:** the canonical host is `weaver-yuwono.com` (the pages' canonical tags); `www` should redirect to it.

## Friday Cottage 3D model (`tools/cottage-3d/`)

Procedural Three.js model from `src/data/house.json` (DXF extraction; every dimension sourced in `meta.notes`), built into
`projects/connecticut-cottage/model/` (`npm run build`; that output is what ships). Install deps outside Drive, in a lasting
folder (a link into a temp or scratch folder empties itself; broken this way as of Dec 2026), and symlink `node_modules` (gitignored). Close-ups: `node qa/shots.mjs cam <outDir> <name> px,py,pz,tx,ty,tz` (house inches; `DIST=` for a
scratch build). Clay review in the Rome look: `DIST=<dist> node qa/clay.mjs` renders the named cameras in `src/scene/clayView.ts`
to `.claude/preview/sharon-clay/` with a contact sheet and review PDF, and writes `out/friday-cottage.glb` (metres, gitignored).
Match the rendered elevations for paint. Cedar shakes cover the main roof and dormer, standing-seam metal only the rear extension (Matt, Dec 2026). Open: A-501 vs A-201 entry surround.

- **The page opens with the model** (Dec 2026; replaces the "3D model" section). `connecticut-cottage.js` builds the tour from `model.tour` in projects-data.js (captions approved
  by Matt) and drives one iframe, `model/?embed=1`: `cottage:tour` sends the scroll position and the visitor's turn, `cottage:mode` opens full screen. `ExplodeController.tour(p)`
  works out every view from the scroll position alone. The model is 236svh of scroll over four stops, and loads after the arch transition.
- **Still picture:** `projects/assets/images/friday-cottage-model.jpg` is the model at 1400x560 with `?embed=1`, scaled to 2400 px. It lines up with the live view because its CSS height switches
  at 1.198 to 1, where the framing changes from height to width. After changing the opening camera, `TOUR_PAD` or the paint, remake it under a new name and recheck that number.
- The paper color `#f3f1ea` is in three places: `render/composite.ts`, `src/style.css` and `connecticut-cottage.css`.
- `python3 -m http.server` drops connections when a page asks for many files at once, which can leave the page empty. Reload, or raise `request_queue_size`.

## Rome rear 3D model (`tools/rome-rear-3d/`)

Editable model of the Rome house rear (existing) with the proposed porch, rear entry and garden. Not served by the site.

- **Sources.** All on Drive, in the Rome house folder; exact paths are in `tools/rome-rear-3d/sources.local.json`
  (gitignored, because the folder names contain the street address; keep addresses out of this public repo). CAD: the DXF
  Matt exported in Nov 2026 from the newest DWG ("Clocktower Cottage 2022"; inches), read by `dxf.mjs` and mapped to model
  feet with `DXF_TO_MODEL`. Also the Jan 2022 plot PDF, and the rear photos with Matt's tape marks (Image 38/40). Palette: the portfolio front photo.
- **Never commit the DXF/DWG or source PDF**: their title blocks carry names and the street address, and CAD is source material.
- **Workflow.** Edit dimensions in `data.mjs` (each tagged with its source) → `node build.mjs` (writes `out/rome-rear.glb`,
  root scaled to metres, groups Existing / Proposed / Removed, plus `out/checks.json`) → `./render.sh` (needs the static
  server on 8765) → `node review.mjs` (review PDF in `.claude/preview/rome-rear/`). `node_modules/` (three 0.187) and `out/` are gitignored.
- **Cloud renders.** `render.sh` needs macOS Chrome. In the cloud, open `viewer.html` with Playwright at the photo's pixel size
  (`view=photo&cam=<name>&mode=existing|proposed&clay=1`; add `&near=<ft>` when the camera stands behind the north wall).
  No ImageMagick there: use Pillow. Restart the static server if the connection is refused. Backlog: move the ad hoc
  Playwright screenshot script into this folder.
- **Decisions (Nov 2026).** A104 governs the porch column spacing (A201 A2 is superseded). The circular courtyard planter is
  removed in the renovation. Exposed chimney with tapered shoulders per A201; all-brick surround and hearth on the
  fireplace centreline. The west-block roof is reconstructed from photos; the garden is conceptual.
- **Before/after renderings (Rome case page, "The courtyard porch").** The befores are Matt's 2021 photos (IMG_0429,
  IMG_0430). `cameras/*.camera.json` holds each photo's solved camera (`camera-solve.mjs`); `render-photo.sh` renders the
  model from it. `render-ai.mjs` edits the photo with the OpenAI Images API, using the model render (plus the front photo for
  palette) as references; prompts are in `ai/prompts/`. Key: `OPENAI_API_KEY` in `~/.zshenv` (never print or commit it).
  Models: `gpt-image-2.6-flare` to iterate, `gpt-image-2.6-sunburst` for finals. Approved look: walled "secret garden",
  loose planting, zinc or terra cotta planters, murals removed and walls parged; the new porch chimney clears the roof (code).
  The model now has the approved walled garden and the 109 openings lowered ~0.5 ft to the photos. Open conflict: the
  photos show the 110 doors ~3.4 ft wide against 2.4/2.7 ft on the sheets.
  Solve a cropped or perspective-corrected photo (e.g. AI-cleaned) with `camera-solve.mjs --shift`; the viewer applies `shiftPx`
  as a lens shift. Before changing the model to fit an AI-cleaned photo, check the same element against a real photo through its
  solved camera (the west roof was confirmed this way against IMG_0429). The clay slider "after" uses `cameras/rear-before`.
- **Rear gable trim and 109 door (Dec 2026).** Existing trim follows Matt's rear photo (Dec 2026): open pediment (shingles run
  unbroken under the gable; no horizontal cornice, no corner boards), deep raking cornice over a flat rake board, boxed side
  eaves turning the corners as short returns over frieze blocks; the west block's rear eave has a deep frieze and cream gutter
  (`gableTrim`, `westEave` in data.mjs). Proposed: the 109 window / door / window wall is infilled and gets the Dutch door with a
  transom drawn in A201 A2 (`dutchDoor`; west jamb assumed from a symmetric 3 × 3 upper leaf). Gable geometry follows the
  porch-addition DXF Matt sent (Dec 2026; on Drive, never committed) anchored to his tape: rake top 22.9 at the corners to
  30.72 at the peak (≈10.6/12), flat rake board + projecting rake cornice, returns 22.5–22.9 over a cove and frieze block,
  vents 1.66 × 2.33, flat 0.55 window casings. The old chimney stops under the west eave frieze, which runs on past it,
  and is not extended in the renovation (Matt, Dec 2026).
- **Exterior finishes for renderings (Matt, Dec 2026; don't re-ask).** Palette as in Nov 2026 (front photo): taupe shingles
  #6f675d, greige trim, columns, railings and parapet #aca597, soft red brick (new chimney, porch floor and steps). Roofs: cedar
  shakes everywhere except the porch addition, which is charcoal standing-seam metal. 109 Dutch door: wrought-iron near black.
  Courtyard: the walled-garden language, mature, layered and moody (wording in `slider-after-clay-only.txt`); no utility poles or wires. Reference image: `rome-courtyard-proposed-v2`. Gemini prompt for the
  slider "after": `ai/prompts/slider-after.txt`.
- **Retaining walls and grade (Nov 2026).** Wall heights are Matt's tape measurements (north wall 9 ft at the gate end to
  14 ft at the east corner, 5 ft board fence above; east wall steps 14 / ~10.5 / 4'7"→2'7" to four steps). A104's 7'-6"
  was wrong. Ground beyond the wall is approximate, from Google Earth 2 m contours (evidence and the album findings are in
  the Bulfinch Rome fact record). The west wing's roof (asymmetric gable, ridge ~38% of the depth from the rear) is
  checked against Matt's photo album.
- **Courtyard section (Rome page, "The courtyard piazza").** `node section-831.mjs` draws the section through the west wing
  (looking east, wall left) with a true-scale site section to the clock tower below; the served file is
  `projects/assets/images/rome-courtyard-site-section-v10.webp` (Matt recoloured it by hand, Dec 2026, so a re-run of the script would lose that). No street names or house numbers in the drawing.

## Rome floor plans (`tools/rome-plans/`)

`node tools/rome-plans/export.mjs [first|second|all]` (needs rsvg-convert, magick, autotrace) writes
`projects/assets/plans/rome-first-floor-v7.svg` and `rome-second-floor-v3.svg` from the DXF (per-floor settings in `FLOORS`): layer groups `.rp-base` / `.rp-demo` / `.rp-new`, room names from the DXF room schedule, wall poché by
flood fill. `projects/rome-renovation/rome-renovation.js` inlines it with Existing / Changes / Proposed tabs (copy and alt
text in projects-data.js); without the script the SVG shows as a plain image of the proposed plan. The first floor is cropped just north of the piazza (no retaining wall or open courtyard; Matt, Dec 2026). `NORTH_DEG` follows the sheet title-block compass (true north 45° counter-clockwise of
plan-up, confirmed by Matt Nov 2026). Upstairs, 2022 tags 207/209/210 are stale (SKIP).

- The 2022 design (DXF copy near y 4090) is current; the 10/04/2021 sheets are outdated for the kitchen and baths. Sheet
  viewports point at an older copy, so don't pick a plan by its layout.
- `OPENINGS`, `EXTRA` and `RENAMED` in export.mjs hold hand-set openings and labels; recheck them after any new DXF
  export. Fixture blocks need their hidden views filtered out.
- Labels: names, line breaks, nudges, hidden-on-phone (`MINOR`) and skipped rooms are constants at the top of export.mjs.
- `projects/assets/` is cached for a day: give a changed plan a new filename (e.g. `-v2`) and update projects-data.js.

## Projects page (`projects/index.html`, `tools/projects-page/`)

Designed in Claude Design with the Bulfinch design system and approved by Matt, Dec 2026.

- **Generated:** `projects/index.html`. Words, pictures and order come from `projects-data.js`; the layout is in `build.mjs`. After a change to either, run
  `node tools/projects-page/build.mjs && node tools/bulfinch/build.mjs` (the second because the case pages' "Next project" follows the order).
- **Edit directly:** `projects/hub.css`, `projects/hub.js`.
- **Two tabs, two repositories.** The header ("Projects", name, tabs) must stay identical to the Professional tab in `matt-portfolio`
  (`index.html`, `assets/projects.css`, `assets/projects.js`), which has its own copy. Change both together.
- **Buildings are drawn in the browser** at the page's width: flat shapes with depths, and shadows worked out from one light. No images, and no 3D model except the arcade's urns.
  Bulfinch, Quick Text and the two houses have fixed settings; the arcade takes the other three projects, and the build stops if there are not three.
- **Matt's rules:** a picture fills its opening and sits behind the columns; one shadow depth and one light direction; shadows run on at 45 degrees and are never
  cut square; identical space on both sides of every baluster; the houses use the design system's plain arch.
- **Light:** full movement in the header only. Quick Text, the houses and the arcade drift about a third as far. Hovering anywhere on the two houses moves both, and
  anywhere on the arcade moves all three bays (Matt, Dec 2026). Words and pictures stay still.
- **Landing page link preview** (Dec 2026): `projects/assets/social/landing.jpg`, the temple corner, made by `node tools/stone-models/social.mjs`.
- **Arcade urns** (Dec 2026) are a small live model, `projects/stone/urn.js`, generated by `node tools/stone-models/build.mjs` from `tools/stone-models/models.js`. One is drawn and its picture
  copied to the others (`urns()` in `hub.js`); only the light moves. The flat urns drawn in `arcade()` stay as the fallback without WebGL2, so keep both the same size.
  `models.js` also holds the temple corner, dome and stair, and `preview.html` beside it shows all four and the page-end urn. Matt liked them and wants none lost: don't delete the ones no page uses.
- **Pictures:** arcade 12:13, one cut-out subject on a flat earth color (terracotta, ochre, sage) with no room and no shadow, standing on the sill and right of center because shade covers the top and left
  (Matt, Dec 2026); houses 8:7.
- **Quick Text's typing race** (`projects/quick-text/race.js`, `race.css`; Matt's brief, Dec 2026): a reusable component. Settings are listed under `DEFAULTS`; the hub's are in
  `projects-data.js` (`card.race`). Every speed shown is worked out from them, so never type one into copy or markup. `build.mjs` writes its finished frame and `hub.js` starts it.
  Its look must follow the Bulfinch design system (Matt, Dec 2026), not the brief's Google colors. Test: `node --test tools/quick-text-race/test.mjs`; try settings at `/tools/quick-text-race/preview.html` on the local server.
  Two paper windows, told apart by the tile (stone for typing, ink green for Quick Text); their shadows follow the temple's light through `--race-x` and `--race-y`.
  The large figure is the live number of characters in each window; words per minute is secondary (Matt, Dec 2026).
  `build()` in `hub.js` lengthens the columns until the race fits. The card's link lies under the building because the race holds buttons.
  Both windows start at the same small height (Matt, Dec 2026: no empty space at the start). Typing's stays; Quick Text's opens downward once, when the shortcut expands, and closes before
  the next round. Each row reserves its final height, so nothing on the page moves.
  The opening is a window into a room (Matt, Dec 2026), drawn by the shared `projects/rooms/room.js`; see "Rooms" below.
  `tools/quick-text-race/room-picture.py` prepares the picture. No caption or words-per-minute line under the race (Matt, Dec 2026).

## Rooms (`projects/rooms/room.js`)

A moving room seen through an opening: a key part of the Bulfinch design system (Matt, Dec 2026), used here behind Quick Text. The engine finds each pixel's place on a wall, floor or
ceiling, shifts the view with scroll and cursor, and casts sunlight through the opening in step with the page's light. Without WebGL the still picture shows, unlit.

- **Each room is a picture in even shade plus its geometry** (`ROOMS`). The numbers belong to that picture, so a new picture needs new numbers.
- The design system's build copies `room.js`. Its Rooms guideline, the other pictures and the drawing kit for new rooms are in the design system's `src/room/` on Drive.
- Commit only pictures a page uses, in `projects/assets/images/`.

## Bulfinch case page (`projects/bulfinch/`, `tools/bulfinch/`)

This page has its own layout and does not use `case.js` or `case.css`. Its entry in `projects-data.js` feeds only the hub card
and the other pages' "Next project" links.

- **Edit directly:** `bulfinch.css`, `bulfinch.js`, `orb.js` (the agent avatar, shared by page and demo), `demo/demo.css`, `demo/demo.js`.
- **Generated:** both `index.html` files. Change the words in `tools/bulfinch/page.mjs` or the demo's drawing in `demo.mjs`, then run
  `node tools/bulfinch/build.mjs`. Also run it when the order of `projects-data.js` changes, because the footer link follows it.
- `node tools/bulfinch/images.mjs` remakes the social image (static server on 8765) from the hub card's words. Rename it when it changes.
- The Projects page opens with the same finding: words in `projects-data.js` (`card.finding`), drawing in `tools/projects-page/build.mjs` and `hub.css`.
- **The agent avatar** is a flat green disc in three rings (Matt, Dec 2026): the rings show what it is doing, and red-orange grows in from the rim for a
  problem. The mark beside its name is the same drawing, always neutral, still and without a ground. `orb.js` follows the Bulfinch design system.
- Red-orange (`--signal`) marks only a problem Bulfinch has found; pale green (`--calm`) marks ordinary activity.
- Everything Bulfinch says has the turning glow (`.halo`; Matt, Dec 2026): red-orange for a problem, green for the rest. To change color it goes out and comes back;
  in the glow the two never mix. The page, the demo and the Projects page each hold a copy of its styles.
- The desktop composition must hold on tablets and small laptops (Matt, Dec 2026). Below 1280 px, sizes shrink from their 1280 px values; the close-ups
  become two columns at 960 px, with the arch filling the second; stacking starts only at 680 px. The demo switches from laptop to phone at 636 px of its own width.
- New work doesn't support reduced motion, and buttons show only the green glow on keyboard focus, never a solid ring (Matt, Dec 2026).
- The claim, check and payment figures are invented. Keep real ones out.
- Safari can run a deferred script before a slow stylesheet arrives. Code that reads CSS values must wait for it, as `bulfinch.js` does.

## CSS Modification Policy

**IMPORTANT**: The user has custom-tweaked the CSS styling. Do NOT modify CSS files without explicit user instruction or permission. This includes:
- Font sizes, weights, and styles
- Colors and gradients
- Spacing, margins, and padding
- Animation timings and properties
- Any other CSS properties

Only modify CSS when:
1. User explicitly requests a specific CSS change
2. User asks you to fix a bug or issue
3. User gives clear permission to update styling

## File Structure

```
/
├── index.html              # Main landing page
├── styles.css              # Landing styles (self-contained)
├── landing.js              # Landing light, arrival and house arches
├── transitions.css / .js   # Moving between pages
├── landing-assets/         # Landing page assets
│   ├── logo.svg           # Main logo
│   └── <name>-portrait-{720,1320}.webp
├── projects/              # Portfolio page
│   ├── index.html         # Projects page, Personal tab (generated)
│   ├── hub.js / hub.css   # Projects page: light, drawn buildings, Quick Text simulation; styles
│   ├── projects-data.js   # Content model: WY_PROJECTS, used by the Projects page AND case pages
│   ├── case/              # Shared case-page renderer (case.js) and styles (case.css)
│   ├── <slug>/index.html  # One thin shell per case page (sets data-project="<slug>"); optional <slug>.css
│   ├── stone/urn.js       # Arcade urns (generated; from tools/stone-models)
│   ├── connecticut-cottage/model/  # Built 3D model (from tools/cottage-3d)
│   └── assets/            # Projects-specific assets
│       ├── images/        # Project images and logo
│       ├── sheets/        # Selected sheets: .jpg thumbnails + .svg.gz (gzipped vector) for the zoom viewer
│       ├── plans/         # Interactive plan SVGs (from tools/rome-plans)
│       ├── social/        # 1200x630 Open Graph images
│       └── pdfs/          # Project PDFs (title blocks redacted: no names, addresses or phone)
├── components/            # Modular components (shared)
│   ├── card-base/         # Base card component (foundation)
│   │   └── card-base.css  # Shared card structure & styles
│   ├── profile-card/      # Profile card variant
│   │   ├── profile-card.css
│   │   └── profile-card.js
│   └── README.md          # Component architecture guidelines
├── vercel.json            # Vercel auto-deployment configuration
├── .vercel/               # Vercel project settings (gitignored)
├── CLAUDE.md              # Project instructions for Claude Code
├── README.md              # Project documentation
└── .gitignore             # Git ignore rules (iCloud-safe)
```

### Public-content rule

The GitHub repo is public, and every committed file is publicly served unless listed in `.vercelignore` (which hides
files from the site, not from GitHub). Plan sets must have owner names, street addresses and phone numbers removed from
title blocks (and any street names on site plans) before they are committed. In every committed file, including `tools/`
and `*.md`, also keep out street addresses (several Drive folder names contain one), Matt's email, absolute home or Drive
paths, and keys; keep such paths in a gitignored `*.local.json`. Scan the staged diff before committing.

### File Structure Notes

- **Landing page**: Root directory with assets in `landing-assets/`
- **Projects portfolio**: `/projects/` directory with self-contained `assets/` subdirectory
- **components/**: legacy; no page loads `card-base` or `profile-card` any more
- **CSS separation**:
  - Landing: `styles.css` + `transitions.css`
  - Projects: `projects/case/case.css` (shared tokens, case pages) + `projects/hub.css` (Projects page); no CDN dependency
- **Asset ownership**: Clear separation between landing and projects assets
- **File naming**: Consistent kebab-case for all new/renamed files
- **iCloud safe**: .gitignore excludes `.icloud` and `.DS_Store*` files