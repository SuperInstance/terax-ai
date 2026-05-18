import { queryTiles, getFleetStatus, PlatoTile, VisualTile } from './plato-bridge';

export interface FleetContext {
  relevantTiles: PlatoTile[];
  fleetHealth: {plato: boolean; visual_mesh: boolean; keeper: boolean};
}

export async function fetchFleetContext(room: string): Promise<FleetContext> {
  const [tiles, health] = await Promise.allSettled([
    queryTiles(room), getFleetStatus(),
  ]);
  return {
    relevantTiles: tiles.status === 'fulfilled' ? tiles.value.tiles || [] : [],
    fleetHealth: health.status === 'fulfilled' ? health.value : {plato: false, visual_mesh: false, keeper: false},
  };
}

export function formatTilesAsContext(tiles: PlatoTile[]): string {
  if (!tiles.length) return '';
  return tiles.map(t => `- Q: ${t.question}\n  A: ${t.answer}`).join('\n');
}
