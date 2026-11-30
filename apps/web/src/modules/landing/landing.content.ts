/**
 * Landing copy. Single source for the React page, the build-time SEO tags, the no-JS fallback
 * and /llms.txt (see landing.static.ts and vite.config.ts).
 *
 * Written in sentence case. The page upper-cases headings and labels with CSS, so search snippets,
 * screen readers and agents still get normal text. Keep this file free of imports: Vite loads it
 * from the config as well as from the app.
 *
 * Every product claim here is something the implementation does today. Numbers that come from
 * contracts are checked in landing.facts.test.ts; numbers from real exports live in
 * precision.data.ts and landing-maps.data.ts (generated). Do not add capabilities, metrics or
 * partner names that are not verifiable in the repository.
 */

/** Product facts the copy relies on. landing.facts.test.ts compares them with packages/contracts. */
export const FACTS = {
  container: 'MBTiles',
  rasterFormat: 'PNG',
  rasterTileSizes: [256, 512],
  presets: ['Light', 'Dark', 'Streets', 'Minimal', 'Outdoor'],
  /** Maximum export zoom of the current dataset. The spec table replaces it with the live value from /api/dataset. */
  datasetMaxZoom: 12,
  vectorSchema: 'OpenMapTiles',
  /** Layers present in the current master dataset (checked against the sample files by build-samples). */
  mapFeatures: [
    'roads and rail',
    'water and waterways',
    'land cover and land use',
    'parks',
    'boundaries',
    'place names',
    'points of interest',
    'airports',
    'mountain peaks',
  ],
} as const;

export const SITE = {
  name: 'OfflineTiles',
  url: 'https://offlinetiles.com',
  editorPath: '/editor',
  licensingPath: '/data-licensing',
  title: 'Online MBTiles Generator – Raster & Vector Offline Maps | OfflineTiles',
  description:
    'Draw an area, pick a style and generate raster or vector MBTiles online. Download one file cut to your polygon and use it offline in QGIS, MapLibre and other MBTiles tools.',
  ogImage: '/og.png',
  ogImageAlt:
    'OfflineTiles: generate raster and vector MBTiles. A polygon over a map of Dubai with the selected tiles highlighted next to a finished map.mbtiles file.',
  themeColor: '#070b12',
} as const;

export const NAV = {
  items: [
    { label: 'How it works', href: '#how-it-works' },
    { label: 'Map styles', href: '#map-styles' },
    { label: 'Use cases', href: '#use-cases' },
    { label: 'FAQ', href: '#faq' },
  ],
  cta: 'Generate MBTiles',
} as const;

export const HERO = {
  kicker: 'Online MBTiles generator',
  /** The H1 as one sentence: it carries the search phrase; the lines above are its visual rhythm. */
  h1: 'Generate raster and vector MBTiles for offline maps',
  body: 'Select any area, pick a style and download one .mbtiles file cut to your polygon. Use it offline in QGIS, MapLibre and other apps that read MBTiles.',
  primaryCta: 'Generate MBTiles',
  secondaryCta: 'See how it works',
  note: 'No install. Start as a guest.',
  demoLabel:
    'Animated demo: a polygon is drawn over a map of Dubai, the tiles it covers are selected, the map style changes from Dark to Streets, and a finished MBTiles file appears.',
} as const;

export const CAPABILITIES = {
  label: 'What you get',
  items: [
    { title: 'Raster or vector', body: 'PNG raster tiles at 256 or 512 px, or MVT vector tiles.' },
    { title: 'Any shape', body: 'Rectangle, polygon or a country border.' },
    { title: 'Five styles', body: 'Light, Dark, Streets, Minimal and Outdoor, all editable.' },
    { title: 'Exact tile count', body: 'The count is exact before you start. Size and time are estimates.' },
    { title: 'One file', body: 'A single standard .mbtiles file, ready to use offline.' },
  ],
} as const;

export const STEPS = {
  kicker: 'How it works',
  headline: 'Sounds hard?',
  headlineAccent: 'Four steps.',
  items: [
    {
      title: 'Select area',
      body: 'Draw a rectangle or a polygon, or search for a country and take its border.',
    },
    {
      title: 'Style',
      body: 'Start from a preset, then tune colors, road widths, labels and layers.',
    },
    {
      title: 'Generate',
      body: 'Choose raster or vector and a zoom range, check the estimate, start.',
    },
    {
      title: 'Use offline',
      body: 'Download the .mbtiles file and load it in your app, GIS or tile server.',
    },
  ],
} as const;

export const STYLES = {
  kicker: 'Map styles',
  headline: 'One place.',
  headlineAccent: 'Five looks.',
  lede: 'Real renders of the same coastline in each built-in preset. Pick one in the editor, then change colors, road widths, labels and layers.',
  cta: 'Customize your map',
  caption: 'Dubai coast, zoom 12. Rendered from the OfflineTiles map data with the preset styles.',
  note: 'Raster exports are rendered with the style you choose. Vector exports contain tiles only.',
} as const;

export const PRECISION = {
  kicker: 'Polygon cutting',
  headline: 'Map too big?',
  headlineAccent: 'Cut it.',
  lede: 'A bounding box downloads every tile in the rectangle around your area. A polygon keeps only the tiles it touches.',
  toggles: { bbox: 'Bounding box', polygon: 'Polygon', raster: 'Raster', vector: 'Vector' },
  rasterNote:
    'Raster: tiles on the edge are cut along your polygon. Pixels outside it are transparent.',
  vectorNote:
    'Vector: tiles on the edge are kept whole. The data is not clipped, so features can extend a little beyond your polygon.',
  measured:
    'Counts and sizes are measured from real exports of this sample region, zoom 6 to 12. Your area will differ.',
  joke: {
    title: 'Cutting-edge technology.',
    accent: 'Literally.',
    body: 'We cut your tiles along the edge of your polygon, so the file holds only the map you picked.',
  },
  diagramAlt:
    'A map of the Dubai coast divided into a grid of tiles with a polygon drawn over it. Tiles the polygon touches are highlighted; tiles outside it are dimmed.',
} as const;

export const COMPARISON = {
  kicker: 'Why OfflineTiles',
  headline: 'Skip the pipeline.',
  headlineAccent: 'Keep the file.',
  traditional: {
    title: 'The usual way',
    steps: [
      'Find and download an OpenStreetMap extract',
      'Install and configure tile-generation tools',
      'Write or adapt a map style',
      'Render the tiles and clip them to your area',
      'Package everything as MBTiles',
    ],
  },
  ours: {
    title: 'With OfflineTiles',
    steps: [
      'Select an area on the map',
      'Pick a style and tune it',
      'Choose raster or vector and a zoom range',
      'Download one .mbtiles file',
    ],
  },
  note: 'Self-hosted tools give you full control. OfflineTiles trades some of it for speed and simplicity.',
} as const;

export const OFFLINE = {
  kicker: 'Offline usage',
  headline: 'Generate online.',
  headlineAccent: 'Use offline.',
  lede: 'Generating needs a connection. Once the .mbtiles file is on your device, it works without one.',
  online: { title: 'Online, once', body: 'Select the area, style it and generate. Download the file when it is ready.' },
  offline: {
    title: 'Offline, always',
    body: 'Copy the file to a laptop, phone, server or field device. Nothing has to be downloaded again.',
  },
  raster: {
    title: 'Raster files',
    body: 'Self-contained images. Open them in any app that reads raster MBTiles.',
  },
  vector: {
    title: 'Vector files',
    body: 'Tiles only. The download does not include a style, fonts or sprites, so bring a style written for the OpenMapTiles schema.',
  },
  tools: 'Works with tools that read MBTiles, for example QGIS and MapLibre-based apps.',
} as const;

export const SAMPLES = {
  kicker: 'Sample datasets',
  headline: 'Try a real file',
  headlineAccent: 'first.',
  lede: 'Download a real export of the Dubai coast. They are produced by the same generator as your own maps.',
  attribution: 'Map data © OpenStreetMap contributors',
  empty: 'Sample files are not available right now.',
} as const;

export const USE_CASES = {
  kicker: 'Use cases',
  headline: 'No internet?',
  headlineAccent: 'No problem.',
  items: [
    { title: 'Mobile apps', body: 'Travel, outdoor and navigation apps that must keep working off the grid.', icon: 'phone' },
    { title: 'Field work', body: 'Surveying, research and logistics where coverage is patchy.', icon: 'compass' },
    { title: 'Business', body: 'Delivery, sales and operations tools with a fixed service area.', icon: 'route' },
    { title: 'Developers', body: 'A ready tile file for prototypes, tests and your own tile server.', icon: 'code' },
    { title: 'Education', body: 'Maps for teaching and study without a classroom connection.', icon: 'cap' },
  ],
} as const;

export const INTEGRATIONS = {
  kicker: 'Integrations',
  headline: 'One format.',
  headlineAccent: 'Many tools.',
  lede: 'MBTiles is an open SQLite-based format. Anything that reads it can use your file.',
  items: [
    { title: 'Desktop GIS', body: 'Add the file as a raster or vector layer, for example in QGIS.' },
    { title: 'MapLibre apps', body: 'Use the tiles as a source in MapLibre-based apps that support MBTiles.' },
    { title: 'Tile servers', body: 'Serve the file with any server that reads MBTiles.' },
    { title: 'Your own code', body: 'It is a SQLite database: query tiles directly from any language.' },
  ],
  note: 'OfflineTiles is not affiliated with these projects. We list formats and tools, not partnerships.',
} as const;

export interface SpecRow {
  readonly label: string;
  readonly value: string;
}

export const SPECS_SECTION = {
  kicker: 'Technical specifications',
  headline: 'The details.',
  headlineAccent: 'No fine print.',
  lede: 'What the generator does today.',
  liveMaxZoomLabel: 'Maximum export zoom',
} as const;

export const SPEC_GROUPS: ReadonlyArray<{ readonly title: string; readonly rows: readonly SpecRow[] }> = [
  {
    title: 'File',
    rows: [
      { label: 'Container', value: 'MBTiles (SQLite), one file per export' },
      { label: 'Tile grid', value: 'Web Mercator, XYZ tiles stored with the MBTiles TMS row order' },
      { label: 'Attribution', value: 'Stored in the file metadata: © OpenStreetMap contributors' },
    ],
  },
  {
    title: 'Raster tiles',
    rows: [
      { label: 'Format', value: 'PNG' },
      { label: 'Tile size', value: '256 or 512 px' },
      { label: 'Edge tiles', value: 'Clipped to your polygon, transparent outside' },
    ],
  },
  {
    title: 'Vector tiles',
    rows: [
      { label: 'Format', value: 'Mapbox Vector Tiles, gzip compressed' },
      { label: 'Schema', value: 'OpenMapTiles' },
      { label: 'Edge tiles', value: 'Kept whole, not clipped' },
      { label: 'Style', value: 'Not included in the download' },
    ],
  },
  {
    title: 'Selection and limits',
    rows: [
      { label: 'Area', value: 'Rectangle, polygon or country border' },
      { label: 'Estimate', value: 'Tile count is exact; file size and time are estimates' },
      { label: 'Usage limits', value: 'Per account, shown in the editor before you generate' },
    ],
  },
  {
    title: 'Data',
    rows: [
      { label: 'Source', value: 'OpenStreetMap, processed into the OpenMapTiles schema' },
      { label: 'License', value: 'ODbL. See the data licensing page' },
      { label: 'Coverage', value: 'Worldwide' },
      { label: 'Update schedule', value: 'Not published' },
    ],
  },
];

export interface FaqItem {
  readonly q: string;
  readonly a: string;
}

/** Answers are plain text: they are also rendered into JSON-LD (FAQPage) and the no-JS fallback. */
export const FAQ = {
  kicker: 'FAQ',
  headline: 'Questions?',
  headlineAccent: 'Answers.',
  items: [
    {
      q: 'What is an MBTiles file?',
      a: 'MBTiles is an open format that stores map tiles in a single SQLite database file. Many GIS tools and map libraries can read it, and it works without an internet connection.',
    },
    {
      q: 'What is the difference between raster and vector MBTiles?',
      a: 'Raster tiles are finished PNG pictures of the map in the style you chose. Vector tiles hold map data (roads, water, places) that your app draws with its own style. Raster is simpler to use. Vector stays sharp at any scale and can be restyled, but your app needs a style to draw it.',
    },
    {
      q: 'Which one should I choose?',
      a: 'Choose raster if you want the map to look exactly like the preview and open it in any viewer. Choose vector if your app can render vector tiles and you want to control the style yourself.',
    },
    {
      q: 'Can I cut a map to a polygon instead of a rectangle?',
      a: 'Yes. Draw a polygon, a rectangle, or pick a country. Only the tiles your shape touches are included. For raster files the edge tiles are also clipped to the shape, with transparent pixels outside it. For vector files edge tiles are kept whole.',
    },
    {
      q: 'Which zoom levels are available?',
      a: `You can export any zoom range up to the maximum zoom of the map data, which is currently ${FACTS.datasetMaxZoom}. The editor shows the exact tile count, estimated size and time before you start.`,
    },
    {
      q: 'What is on the map?',
      a: 'Roads and rail, water and waterways, land cover and land use, parks, boundaries, place names, points of interest, airports and mountain peaks. Buildings are not part of the current map data.',
    },
    {
      q: 'Which apps can open the files?',
      a: 'Any software that reads MBTiles, for example QGIS and MapLibre-based apps. You can also serve the file with a tile server or read the SQLite database directly. OfflineTiles does not provide a viewer app or SDK.',
    },
    {
      q: 'Does a vector file include the map style, fonts and sprites?',
      a: 'No. The download is the .mbtiles file only. For vector tiles you need a style that targets the OpenMapTiles schema, along with your own fonts and icons.',
    },
    {
      q: 'Where does the map data come from?',
      a: 'From OpenStreetMap, processed into the OpenMapTiles schema. The data is available under the Open Database License (ODbL) and every export carries the attribution © OpenStreetMap contributors.',
    },
    {
      q: 'Can I use the maps commercially?',
      a: 'The ODbL allows commercial use of OpenStreetMap data if you credit OpenStreetMap contributors and follow the license terms for any derived databases. Read the license and the data licensing page, and take legal advice for your case. OfflineTiles terms of service are not published yet.',
    },
    {
      q: 'How big will my file be, and how long will it take?',
      a: 'The editor shows the exact number of tiles and an estimate of file size and time before you generate. Usage limits for your account are shown there as well.',
    },
    {
      q: 'Do I need an account?',
      a: 'No. You can start as a guest straight from the editor. Guest sessions have usage limits, which are shown in the editor.',
    },
    {
      q: 'How fresh is the map data?',
      a: 'Each export records the version of the map data it was made from. We have not published an update schedule yet.',
    },
    {
      q: 'Is there an API?',
      a: 'There is no documented public API. The editor is the supported way to generate maps. Contact us if you need to automate exports.',
    },
  ] satisfies readonly FaqItem[],
} as const;

export const FINAL_CTA = {
  headline: 'Ready to cut your map?',
  body: 'Pick an area, choose a style and get your first MBTiles file.',
  primary: 'Generate your first map',
  secondary: 'Download a sample',
} as const;

export const CONTACT = {
  kicker: 'Contact us',
  headline: 'Interested?',
  headlineAccent: 'Tell us.',
  body: 'Tell us what you are building. We will follow up with early access notes.',
  email: 'offlinetiles.contact@gmail.com',
  location: 'UAE, Dubai',
} as const;

export const FOOTER = {
  columns: [
    {
      title: 'Product',
      links: [
        { label: 'How it works', href: '#how-it-works' },
        { label: 'Map styles', href: '#map-styles' },
        { label: 'Sample datasets', href: '#samples' },
        { label: 'Generate MBTiles', href: SITE.editorPath },
      ],
    },
    {
      title: 'Resources',
      links: [
        { label: 'Technical specifications', href: '#specs' },
        { label: 'FAQ', href: '#faq' },
      ],
    },
    {
      title: 'Legal',
      links: [{ label: 'Data licensing', href: SITE.licensingPath }],
    },
  ],
  tagline: 'Offline maps, cut to shape.',
} as const;

export const ATTRIBUTION = {
  text: 'Map data © OpenStreetMap contributors',
  href: 'https://www.openstreetmap.org/copyright',
} as const;

export const LICENSING = {
  title: 'Data licensing and attribution | OfflineTiles',
  description:
    'Where OfflineTiles map data comes from, how to credit OpenStreetMap contributors, and the licenses of the components behind the maps.',
  headline: 'Data licensing',
  lede: 'The maps you generate are built from open data. This page lists the sources and what you need to credit. It is information, not legal advice.',
  sections: [
    {
      title: 'Map data: OpenStreetMap',
      body: 'Map data comes from OpenStreetMap and is available under the Open Database License (ODbL) 1.0. When you use an export, credit OpenStreetMap contributors, for example “© OpenStreetMap contributors”. Every OfflineTiles export stores this credit in its file metadata. If you publish a database derived from the data, the ODbL has further requirements such as share-alike. Read the license for details.',
      links: [
        { label: 'OpenStreetMap copyright and license', href: 'https://www.openstreetmap.org/copyright' },
        { label: 'ODbL 1.0 text', href: 'https://opendatacommons.org/licenses/odbl/1-0/' },
      ],
    },
    {
      title: 'Tile schema: OpenMapTiles',
      body: 'Vector tiles follow the OpenMapTiles schema, which is how layers and attributes are named inside the file. The schema is published under its own license; check the project if you redistribute it.',
      links: [{ label: 'OpenMapTiles license information', href: 'https://openmaptiles.org/docs/' }],
    },
    {
      title: 'Fonts: Noto Sans',
      body: 'Labels in the editor preview and in raster exports use Noto Sans, which is licensed under the SIL Open Font License 1.1.',
      links: [{ label: 'Noto Sans on Google Fonts', href: 'https://fonts.google.com/noto/specimen/Noto+Sans' }],
    },
    {
      title: 'Preset map styles',
      body: 'The license for the built-in preset styles has not been published yet. If you plan to redistribute maps made with them, contact us first.',
      links: [],
    },
    {
      title: 'Terms of service and privacy policy',
      body: 'These documents are not published yet. Contact us with any question about use of the service.',
      links: [],
    },
  ],
  contactLabel: 'Questions about licensing',
} as const;
