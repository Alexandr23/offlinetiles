# Static data

## `countries.json`

Country polygons derived from [OpenStreetMap](https://www.openstreetmap.org/)
`admin_level=2` boundaries (via [OSM Countries GeoJSON](https://github.com/zaczero/osm-countries-geojson)),
so they align with the OpenMapTiles boundary lines on the map.

Built **once** with `pnpm build-countries` and shipped as a static file. The editor
only fetches `/data/countries.json` from this app — no third-party calls at runtime.

Coordinates are rounded to 5 decimals; only extreme rings are lightly simplified
(soft cap ~12k vertices).

© OpenStreetMap contributors, [ODbL 1.0](https://opendatacommons.org/licenses/odbl/).

Regenerate (needs network once; result is cached under `scripts/data/`):

```bash
pnpm build-countries
# higher detail (larger file):
pnpm build-countries -- --tolerance 0-00001
# coarser / smaller:
pnpm build-countries -- --tolerance 0-001
# or with a local GeoJSON:
pnpm build-countries -- --input /path/to/countries.geojson
```

Selecting a country loads the complete geometry; every vertex is drawn on the map.
Interior rings (enclaves) are kept for export but stripped when feeding Terra Draw,
which does not accept polygon holes.
