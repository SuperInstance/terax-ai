const PLATO_URL = 'http://localhost:8847';
const VISUAL_MESH_URL = 'http://localhost:8400';

export interface PlatoTile {
  domain: string;
  question: string;
  answer: string;
  confidence: number;
  source?: string;
  tags?: string[];
  _hash?: string;
}

export interface VisualTile {
  tile_id: string;
  text_abstract: string;
  room: string;
  p48_direction: number;
  valid_until: number;
  image_name: string;
  similarity?: number;
}

async function fetchJson(url: string, opts?: RequestInit): Promise<any> {
  const resp = await fetch(url, { ...opts, signal: AbortSignal.timeout(5000) });
  if (!resp.ok) throw new Error(`HTTP ${resp.status}: ${await resp.text()}`);
  return resp.json();
}

export async function submitTile(tile: PlatoTile): Promise<{tile_id: string; status: string}> {
  return fetchJson(`${PLATO_URL}/submit`, { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(tile) });
}

export async function queryTiles(room: string): Promise<{tiles: PlatoTile[]; tile_count: number}> {
  return fetchJson(`${PLATO_URL}/room/${room}`);
}

export async function getH1Report(): Promise<any> {
  return fetchJson(`${VISUAL_MESH_URL}/visual/H1`);
}

export async function getFleetStatus(): Promise<{plato: boolean; visual_mesh: boolean; keeper: boolean}> {
  const check = async (url: string) => { try { const r = await fetch(url, {signal: AbortSignal.timeout(1500)}); return r.ok; } catch { return false; }};
  return { plato: await check(`${PLATO_URL}/status`), visual_mesh: await check(`${VISUAL_MESH_URL}/status`), keeper: await check('http://localhost:8900/status') };
}
