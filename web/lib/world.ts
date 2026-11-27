import 'server-only'
import { geoEqualEarth, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import type { FeatureCollection, Geometry } from 'geojson'
import type { Topology } from 'topojson-specification'
import world from 'world-atlas/countries-110m.json'
import { ISO_NUMERIC } from './geo'

export interface Shape { id: string; iso3: string | null; d: string }
export const MAP_W = 960
export const MAP_H = 470

/** Project the world once at build time; the browser only receives path strings. Antarctica is dropped. */
export function worldShapes(): Shape[] {
  const topo = world as unknown as Topology
  const fc = feature(topo, topo.objects.countries) as unknown as FeatureCollection<Geometry, { name: string }>
  const features = fc.features.filter((f) => f.id !== '010')
  const projection = geoEqualEarth().fitExtent([[4, 4], [MAP_W - 4, MAP_H - 4]], { type: 'FeatureCollection', features } as FeatureCollection)
  const path = geoPath(projection)
  const byNumeric = Object.fromEntries(Object.entries(ISO_NUMERIC).map(([iso, n]) => [n, iso]))
  return features.map((f) => ({ id: String(f.id), iso3: byNumeric[String(f.id)] ?? null, d: path(f) ?? '' })).filter((s) => s.d)
}
