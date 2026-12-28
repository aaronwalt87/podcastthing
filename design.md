# AW–01 — Personal information console

Active design direction: September 2026. Inspired by the physical design of
Teenage Engineering's EP–133: warm gray molded panels, black displays, orange
controls, printed labels and raised keys. AW–01 is Aaron's original identity.
No Teenage Engineering branding, product photography or product claims are used.

## Design system

`src/app/globals.css` owns the palette, typography, surfaces and control recipes.
Legacy `ink-*` names are light surfaces; `paper*` are text. `olive*` names remain
compatibility aliases for neutral charcoal and gray; no green theme remains.

- Ground: warm gray `#e5e3df`; panels: `#f1f0ed` and `#ddd9d3`.
- Text: `#22211f`, `#494641`, `#5b5751`.
- Display: `#181918` with warm white readouts and restrained blue/orange signals.
- Orange physical controls: `#ff5c24` with dark text. Orange text on light
  surfaces uses darker `--ember: #a93412` for readable contrast.
- Radii: 2–6px. Squared buttons, restrained bevels and 2–4px key shadows.
- Instrument Sans for titles and body; JetBrains Mono for data and labels.
- Compact titles, numbered channels, thin rules and clear data hierarchy.
- Literal palette values are allowed in global tokens and generated metadata
  images. Components use tokens.

## Hero console · Revision 02

The instrument is the hero. A short entry animation seats the display and keys
without pinning scroll. Reduced motion renders the assembled device immediately.
The desktop layout places the screen beside the pads. Phones stack the two.
A native range under the tuning dial and separate previous/next buttons step
through stories, quotes and episodes. Channel selection persists locally when
storage permits. No channel starts audio automatically.

The display uses publisher links, provider times and saved playback positions.
The market trace represents historical daily closes. The episode transport and
the fixed player share one audio element, with unavailable recordings excluded
from the queue. The orange key follows the selected channel. The archive remains
available both from the console and the main navigation.

## Rest of the site

Shared chrome uses an AW–01 nameplate, rectangular navigation keys and gray
surfaces. Page mastheads are inset panels with numbered channel labels. News
filters, market boards, podcast covers, player and admin use the same tokens.
Black chart displays draw only the actual market series; generated mountain
ridges and the old sculpture system have been retired. Existing APIs, storage,
authentication, caching, sorting, filtering and audio persistence remain intact.

## Accessibility and verification

- Native buttons/links/ranges, visible focus and keyboard controls.
- Readable semantic text colors verified against all normal light surfaces.
- Dark labels on bright orange keys; warm white on black displays.
- Signed market values, source labels, timestamps and transcript availability.
- Reduced-motion and increased-contrast preferences supported.
- Player clearance, skip link, hidden disclosure behavior and focus management
  remain in place. Engraved ornamental text may be small; action labels remain
  legible and have accessible names.
- Run `npm run lint`, `npm run build`, `node scripts/theme-check.mjs` and
  `node scripts/motion-check.mjs`; inspect the rendered console and routes.

Known limitation: third-party episodes may lack publisher transcripts. The
archive continues to disclose transcript availability and links to the source.

## Markets / Operate

The market observatory pairs an analog breadth gauge with clickable sector
meters. Tiles use equal widths by default. Dated caps can weight the extra space
within each row. The company inspector follows sector selection. A rotary range
control mirrors the seven time buttons on the comparison display.
Orange identifies selection; signed changes carry gain/loss semantics. The
comparison uses distinct line patterns as well as colors, a keyboard/touch date
slider, explicit provider dates and honest missing-history states. The full
sortable quote table remains below. Chart width follows its container; on small
screens the inspector stacks beneath the tiles. No decorative chart motion.
