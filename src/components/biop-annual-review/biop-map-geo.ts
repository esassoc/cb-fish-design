// Geography for the BiOp review map (cbf-biop-review-map): the real BiOp
// population boundaries from CBFish (src/data/biop-population-geo.mjs, shared
// with the data module, which places the invented worksites inside them), and
// the connector from a nearby WSE to the edge it sits just outside.
import { POPULATION_SHAPES, shapesFor, nearestEdge } from '../../data/biop-population-geo.mjs';

export type LatLng = [number, number];
export type PopulationShape = (typeof POPULATION_SHAPES)[number];

export { POPULATION_SHAPES };

/** Where a nearby WSE's connector line lands: the nearest edge of its population. */
export function nearestEdgeOf(population: string, p: LatLng): LatLng {
  return nearestEdge(p, shapesFor(population)).at as LatLng;
}
