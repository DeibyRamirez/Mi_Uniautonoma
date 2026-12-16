import {
  DEFAULT_DESTINATION_ID,
  DEFAULT_ORIGIN_ID,
  FLOORS,
  STAIR_LINKS,
  STAIR_WEIGHT,
  type FloorSeed,
  type PlaceSeed,
  type Point,
  type Rect,
} from "./data";

export interface MapPlace {
  id: string;
  legacyId: string;
  name: string;
  pending: boolean;
  floor: number;
  rect: Rect;
  door: Point;
  /** Clave del nodo del grafo donde está la puerta. */
  nodeKey: string;
}

export interface MapNode {
  key: string;
  floor: number;
  x: number;
  y: number;
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface FloorLayout {
  floor: number;
  places: MapPlace[];
  /** Pasillos originales (sin cortes por puertas) para dibujar el plano. */
  corridors: Point[][];
  bounds: Bounds;
}

export interface StairLinkInfo {
  fromKey: string;
  toKey: string;
  fromFloor: number;
  toFloor: number;
}

export type RouteStepKind = "walk" | "stairs" | "arrive";
export type RouteSide = "left" | "right";

export interface RouteStep {
  kind: RouteStepKind;
  text: string;
  /** Piso al que pertenece el paso (en escaleras, el piso de llegada). */
  floor: number;
  /** Solo en escaleras: piso del que se sale. */
  fromFloor?: number;
  /** Solo en pasos de caminata: giro respecto al tramo anterior. */
  side?: RouteSide;
}

export interface RouteResult {
  origin: MapPlace;
  destination: MapPlace;
  samePlace: boolean;
  nodes: MapNode[];
  steps: RouteStep[];
  /** Pisos por los que pasa la ruta, en orden. */
  floors: number[];
}

export interface CampusMap {
  floors: FloorLayout[];
  places: MapPlace[];
  stairs: StairLinkInfo[];
  defaultOriginId: string;
  defaultDestinationId: string;
  getPlace: (id: string) => MapPlace | undefined;
  resolvePlaceId: (input: string | null | undefined) => MapPlace | undefined;
  findRoute: (originId: string, destinationId: string) => RouteResult;
}

interface Graph {
  nodes: Map<string, MapNode>;
  adjacency: Map<string, Map<string, number>>;
  placeNodeKeys: Map<string, string>;
}

const SHORT_LEG = 30;

function nodeKey(floor: number, x: number, y: number): string {
  return `${floor}:${x},${y}`;
}

function parsePointList(line: string): Point[] {
  return line
    .trim()
    .split(/\s+/)
    .map((pair) => {
      const [x, y] = pair.split(",").map(Number);
      return [x, y] as Point;
    });
}

function normalizeKey(value: string): string {
  return value
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function buildGraph(
  floors: FloorSeed[],
  stairLinks: ReadonlyArray<readonly [string, string]>,
): Graph {
  const nodes = new Map<string, MapNode>();
  const adjacency = new Map<string, Map<string, number>>();
  const placeNodeKeys = new Map<string, string>();

  const getNode = (floor: number, x: number, y: number) => {
    const key = nodeKey(floor, x, y);
    if (!nodes.has(key)) {
      nodes.set(key, { key, floor, x, y });
      adjacency.set(key, new Map());
    }
    return key;
  };

  const link = (a: string, b: string, distance?: number) => {
    if (a === b) return;
    const A = nodes.get(a);
    const B = nodes.get(b);
    if (!A || !B) return;
    const d = distance ?? Math.hypot(A.x - B.x, A.y - B.y);
    adjacency.get(a)!.set(b, d);
    adjacency.get(b)!.set(a, d);
  };

  for (const floorData of floors) {
    const floor = floorData.floor;
    const segments: Array<[string, string]> = [];

    for (const line of floorData.corridors) {
      const points = parsePointList(line);
      const keys = points.map(([x, y]) => getNode(floor, x, y));
      for (let i = 1; i < keys.length; i += 1) {
        segments.push([keys[i - 1], keys[i]]);
      }
    }

    for (const place of floorData.places) {
      const [doorX, doorY] = place.door;
      let best: { index: number; distance: number; x: number; y: number } | null =
        null;

      segments.forEach(([a, b], index) => {
        const A = nodes.get(a)!;
        const B = nodes.get(b)!;
        const dx = B.x - A.x;
        const dy = B.y - A.y;
        const lengthSq = dx * dx + dy * dy;
        const t = lengthSq
          ? Math.max(
              0,
              Math.min(
                1,
                ((doorX - A.x) * dx + (doorY - A.y) * dy) / lengthSq,
              ),
            )
          : 0;
        const px = Math.round(A.x + t * dx);
        const py = Math.round(A.y + t * dy);
        const distance = Math.hypot(doorX - px, doorY - py);
        if (!best || distance < best.distance) {
          best = { index, distance, x: px, y: py };
        }
      });

      // Toda planta tiene al menos un pasillo; el HTML original asumía lo mismo.
      const match = best as unknown as {
        index: number;
        distance: number;
        x: number;
        y: number;
      };
      const [a, b] = segments[match.index];
      const q = getNode(floor, match.x, match.y);
      const door = getNode(floor, doorX, doorY);
      if (q !== a && q !== b) {
        segments.splice(match.index, 1, [a, q], [q, b]);
      }
      segments.push([q, door]);
      placeNodeKeys.set(place.id, door);
    }

    for (const [a, b] of segments) {
      if (a !== b) link(a, b);
    }
  }

  for (const [from, to] of stairLinks) {
    if (nodes.has(from) && nodes.has(to)) {
      link(from, to, STAIR_WEIGHT);
    }
  }

  return { nodes, adjacency, placeNodeKeys };
}

function shortestPath(
  graph: Graph,
  startKey: string,
  targetKey: string,
): MapNode[] {
  if (!graph.nodes.has(startKey) || !graph.nodes.has(targetKey)) return [];

  const distances = new Map<string, number>([[startKey, 0]]);
  const previous = new Map<string, string>();
  const visited = new Set<string>();

  for (;;) {
    let current: string | undefined;
    let bestDistance = Infinity;
    for (const [key, distance] of distances) {
      if (!visited.has(key) && distance < bestDistance) {
        bestDistance = distance;
        current = key;
      }
    }
    if (!current || current === targetKey) break;
    visited.add(current);

    const neighbors = graph.adjacency.get(current);
    if (!neighbors) continue;
    for (const [neighbor, weight] of neighbors) {
      if (visited.has(neighbor)) continue;
      const candidate = bestDistance + weight;
      if (
        !distances.has(neighbor) ||
        candidate < distances.get(neighbor)!
      ) {
        distances.set(neighbor, candidate);
        previous.set(neighbor, current);
      }
    }
  }

  if (!distances.has(targetKey)) return [];
  const pathKeys = [targetKey];
  while (pathKeys[0] !== startKey) {
    const parent = previous.get(pathKeys[0]);
    if (!parent) return [];
    pathKeys.unshift(parent);
  }
  return pathKeys.map((key) => graph.nodes.get(key)!);
}

type Vec = [number, number];

function legDirection(a: MapNode, b: MapNode): Vec | null {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  if (!length) return null;
  return Math.abs(dx) > Math.abs(dy)
    ? [Math.sign(dx), 0]
    : [0, Math.sign(dy)];
}

/** En coordenadas de pantalla (y hacia abajo), cruz positivo = derecha. */
function turnSide(previous: Vec, next: Vec): RouteSide | "" {
  const cross = previous[0] * next[1] - previous[1] * next[0];
  return cross > 0 ? "right" : cross < 0 ? "left" : "";
}

function sideWord(side: RouteSide): string {
  return side === "right" ? "derecha" : "izquierda";
}

function buildSteps(
  nodes: MapNode[],
  destination: MapPlace,
  samePlace: boolean,
): RouteStep[] {
  if (nodes.length === 0) {
    return [
      {
        kind: "arrive",
        text: "No hay una ruta disponible para este recorrido.",
        floor: destination.floor,
      },
    ];
  }

  if (samePlace) {
    return [
      {
        kind: "arrive",
        text: `Ya estás en ${destination.name}.`,
        floor: destination.floor,
      },
    ];
  }

  interface Leg {
    length: number;
    direction: Vec;
  }

  const steps: RouteStep[] = [];
  let legs: Leg[] = [];
  let currentFloor = nodes[0].floor;

  const closeFloor = (finish: boolean) => {
    const merged: Leg[] = [];
    legs.forEach((leg, index) => {
      if (
        index &&
        leg.length < SHORT_LEG &&
        !(finish && index === legs.length - 1)
      ) {
        return;
      }
      const last = merged.at(-1);
      if (last && last.direction[0] === leg.direction[0] && last.direction[1] === leg.direction[1]) {
        last.length += leg.length;
      } else {
        merged.push({ ...leg });
      }
    });

    const doorLeg = finish && merged.length > 1 ? merged.pop()! : null;

    merged.forEach((leg, index) => {
      const side = index ? turnSide(merged[index - 1].direction, leg.direction) : "";
      steps.push({
        kind: "walk",
        text: side
          ? `Gira a la ${sideWord(side)} y avanza por el pasillo.`
          : "Avanza por el pasillo.",
        floor: currentFloor,
        side: side || undefined,
      });
    });

    if (finish) {
      let side: RouteSide | "" = "";
      if (doorLeg && merged.length > 0) {
        side = turnSide(merged.at(-1)!.direction, doorLeg.direction);
      }
      steps.push({
        kind: "arrive",
        text: side
          ? `Llegaste a ${destination.name}, a tu ${sideWord(side)}.`
          : `Llegaste a ${destination.name}.`,
        floor: destination.floor,
        side: side || undefined,
      });
    }

    legs = [];
  };

  for (let i = 1; i < nodes.length; i += 1) {
    const a = nodes[i - 1];
    const b = nodes[i];
    if (a.floor !== b.floor) {
      closeFloor(false);
      const text = `${b.floor > a.floor ? "Sube" : "Baja"} por las escaleras al piso ${b.floor}.`;
      const last = steps.at(-1);
      if (last && last.kind === "stairs") {
        last.text = text;
        last.floor = b.floor;
      } else {
        steps.push({
          kind: "stairs",
          text,
          floor: b.floor,
          fromFloor: a.floor,
        });
      }
      currentFloor = b.floor;
    } else {
      const direction = legDirection(a, b);
      if (direction) {
        const length = Math.hypot(b.x - a.x, b.y - a.y);
        legs.push({ length, direction });
      }
    }
  }

  closeFloor(true);
  return steps;
}

function boundsOfRect(rect: Rect): Bounds {
  const [x1, y1, x2, y2] = rect;
  return { minX: x1, minY: y1, maxX: x2, maxY: y2 };
}

function unionBounds(a: Bounds, b: Bounds): Bounds {
  return {
    minX: Math.min(a.minX, b.minX),
    minY: Math.min(a.minY, b.minY),
    maxX: Math.max(a.maxX, b.maxX),
    maxY: Math.max(a.maxY, b.maxY),
  };
}

export function buildCampusMap(
  floorSeeds: FloorSeed[] = FLOORS,
  stairLinks: ReadonlyArray<readonly [string, string]> = STAIR_LINKS,
): CampusMap {
  const graph = buildGraph(floorSeeds, stairLinks);
  const places: MapPlace[] = [];
  const floors: FloorLayout[] = [];

  for (const seed of floorSeeds) {
    const floorPlaces: MapPlace[] = seed.places.map((place: PlaceSeed) => {
      const built: MapPlace = {
        id: place.id,
        legacyId: place.legacyId,
        name: place.name,
        pending: place.pending,
        floor: seed.floor,
        rect: place.rect,
        door: place.door,
        nodeKey: graph.placeNodeKeys.get(place.id)!,
      };
      places.push(built);
      return built;
    });

    let bounds = boundsOfRect(floorPlaces[0].rect);
    for (const place of floorPlaces) {
      bounds = unionBounds(bounds, boundsOfRect(place.rect));
    }

    floors.push({
      floor: seed.floor,
      places: floorPlaces,
      corridors: seed.corridors.map(parsePointList),
      bounds,
    });
  }

  const placesById = new Map(places.map((place) => [place.id, place]));
  const aliasToId = new Map<string, string>();
  for (const place of places) {
    aliasToId.set(normalizeKey(place.id), place.id);
    aliasToId.set(normalizeKey(place.legacyId), place.id);
  }

  const stairs: StairLinkInfo[] = stairLinks.map(([fromKey, toKey]) => {
    const from = graph.nodes.get(fromKey);
    const to = graph.nodes.get(toKey);
    if (!from || !to) {
      throw new Error(`Escalera sin nodo de pasillo: ${fromKey} → ${toKey}`);
    }
    return {
      fromKey,
      toKey,
      fromFloor: from.floor,
      toFloor: to.floor,
    };
  });

  const getPlace = (id: string) => placesById.get(id);

  const resolvePlaceId = (input: string | null | undefined) => {
    if (!input) return undefined;
    const raw = input.trim();
    if (!raw) return undefined;
    let decoded = raw;
    try {
      decoded = decodeURIComponent(raw);
    } catch {
      decoded = raw;
    }
    const candidates = [decoded, raw];
    for (const candidate of candidates) {
      const id = aliasToId.get(normalizeKey(candidate));
      if (id) return placesById.get(id);
    }
    return undefined;
  };

  const findRoute = (originId: string, destinationId: string): RouteResult => {
    const origin = resolvePlaceId(originId);
    const destination = resolvePlaceId(destinationId);
    if (!origin || !destination) {
      throw new Error(
        `Sitio desconocido: origen="${originId}", destino="${destinationId}"`,
      );
    }
    const nodes = shortestPath(graph, origin.nodeKey, destination.nodeKey);
    const samePlace = origin.id === destination.id;
    const steps = buildSteps(nodes, destination, samePlace);
    const routeFloors = [...new Set(nodes.map((node) => node.floor))];
    return {
      origin,
      destination,
      samePlace,
      nodes,
      steps,
      floors: routeFloors,
    };
  };

  return {
    floors,
    places,
    stairs,
    defaultOriginId: DEFAULT_ORIGIN_ID,
    defaultDestinationId: DEFAULT_DESTINATION_ID,
    getPlace,
    resolvePlaceId,
    findRoute,
  };
}

export const campusMap = buildCampusMap();
