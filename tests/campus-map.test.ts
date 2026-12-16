import { describe, expect, it } from "vitest";
import {
  DEFAULT_DESTINATION_ID,
  DEFAULT_ORIGIN_ID,
  PENDING_NOTE,
  STAIR_LINKS,
  campusMap,
} from "@/lib/campus-map";

const { places, floors } = campusMap;

describe("datos del mapa de la sede", () => {
  it("tiene 6 pisos y 69 sitios con identificadores estables únicos", () => {
    expect(floors).toHaveLength(6);
    expect(floors.map((floor) => floor.floor)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(places).toHaveLength(69);

    const ids = new Set(places.map((place) => place.id));
    expect(ids.size).toBe(places.length);
    for (const place of places) {
      expect(place.id).toMatch(/^p[1-6]-[a-z0-9-]+$/);
      expect(place.nodeKey).toMatch(/^[1-6]:\d+,\d+$/);
    }
  });

  it("no repite nombres visibles dentro del mismo piso", () => {
    for (const floor of floors) {
      const names = floor.places.map((place) => place.name);
      expect(new Set(names).size).toBe(names.length);
    }
  });

  it("resuelve los slugs nuevos y los identificadores antiguos", () => {
    expect(campusMap.resolvePlaceId("p1-recepcion")?.name).toBe("Recepción");
    expect(campusMap.resolvePlaceId("1-Recepción")?.id).toBe("p1-recepcion");
    expect(campusMap.resolvePlaceId("2-Salón 201")?.id).toBe("p2-salon-201");
    expect(campusMap.resolvePlaceId("2-Sal%C3%B3n%20201")?.id).toBe(
      "p2-salon-201",
    );
    expect(campusMap.resolvePlaceId("p1-oficina-1-1")?.name).toBe(
      "Oficina 1-1",
    );
    expect(campusMap.resolvePlaceId("1-Oficina 2")?.id).toBe("p1-oficina-1-2");
    expect(campusMap.resolvePlaceId("no-existe")).toBeUndefined();
    expect(campusMap.resolvePlaceId("")).toBeUndefined();
    expect(campusMap.resolvePlaceId(null)).toBeUndefined();
  });

  it("conserva los orígenes por defecto y la nota de datos preliminares", () => {
    expect(campusMap.getPlace(DEFAULT_ORIGIN_ID)?.name).toBe("Recepción");
    expect(campusMap.getPlace(DEFAULT_DESTINATION_ID)?.name).toBe("Salón 201");
    expect(PENDING_NOTE).toMatch(/preliminar/i);
  });

  it("las escaleras conectan pisos adyacentes existentes", () => {
    expect(campusMap.stairs).toHaveLength(6);
    expect(STAIR_LINKS).toHaveLength(6);
    for (const stair of campusMap.stairs) {
      expect(Math.abs(stair.toFloor - stair.fromFloor)).toBe(1);
      expect(stair.fromKey.startsWith(`${stair.fromFloor}:`)).toBe(true);
      expect(stair.toKey.startsWith(`${stair.toFloor}:`)).toBe(true);
    }
  });

  it("cada sitio tiene puerta conectada al grafo y sin solapamientos", () => {
    for (const floor of floors) {
      for (const place of floor.places) {
        const [x1, y1, x2, y2] = place.rect;
        expect(x2).toBeGreaterThan(x1);
        expect(y2).toBeGreaterThan(y1);
        expect(place.nodeKey.startsWith(`${floor.floor}:`)).toBe(true);
      }
      for (let i = 0; i < floor.places.length; i += 1) {
        for (let j = i + 1; j < floor.places.length; j += 1) {
          const A = floor.places[i].rect;
          const B = floor.places[j].rect;
          const overlapX = Math.min(A[2], B[2]) - Math.max(A[0], B[0]);
          const overlapY = Math.min(A[3], B[3]) - Math.max(A[1], B[1]);
          expect(overlapX > 0 && overlapY > 0).toBe(false);
        }
      }
    }
  });
});

describe("motor de rutas", () => {
  it("calcula una ruta entre pisos con escaleras y llegada al destino", () => {
    const route = campusMap.findRoute("p1-recepcion", "p2-salon-201");
    expect(route.samePlace).toBe(false);
    expect(route.floors).toEqual([1, 2]);
    expect(route.nodes[0].key).toBe(route.origin.nodeKey);
    expect(route.nodes.at(-1)?.key).toBe(route.destination.nodeKey);

    const stairs = route.steps.filter((step) => step.kind === "stairs");
    expect(stairs).toHaveLength(1);
    expect(stairs[0]).toMatchObject({ floor: 2, fromFloor: 1 });
    expect(stairs[0].text).toMatch(/^Sube por las escaleras al piso 2\.$/);

    const last = route.steps.at(-1)!;
    expect(last.kind).toBe("arrive");
    expect(last.floor).toBe(2);
    expect(last.text).toMatch(/^Llegaste a Salón 201/);
  });

  it("calcula rutas dentro del mismo piso sin escaleras", () => {
    const route = campusMap.findRoute("p1-salon-101", "p2-salon-202");
    expect(route.floors).toEqual([1, 2]);
    expect(route.steps.some((step) => step.kind === "stairs")).toBe(true);

    const sameFloor = campusMap.findRoute("p1-salon-101", "p1-salon-102");
    expect(sameFloor.floors).toEqual([1]);
    expect(sameFloor.steps.some((step) => step.kind === "stairs")).toBe(false);
    expect(sameFloor.steps.at(-1)?.text).toMatch(/^Llegaste a Salón 102/);
  });

  it("indica cuando el origen y el destino son el mismo sitio", () => {
    const route = campusMap.findRoute("p1-recepcion", "p1-recepcion");
    expect(route.samePlace).toBe(true);
    expect(route.nodes).toHaveLength(1);
    expect(route.steps).toEqual([
      { kind: "arrive", text: "Ya estás en Recepción.", floor: 1 },
    ]);
  });

  it("resuelve rutas con identificadores antiguos", () => {
    const route = campusMap.findRoute("1-Recepción", "2-Salón 201");
    expect(route.destination.id).toBe("p2-salon-201");
    expect(route.steps.at(-1)?.text).toMatch(/^Llegaste a Salón 201/);
  });

  it("lanza error con sitios desconocidos", () => {
    expect(() => campusMap.findRoute("no-existe", "p1-recepcion")).toThrow();
    expect(() => campusMap.findRoute("p1-recepcion", "no-existe")).toThrow();
  });

  it("valida los 69×69 recorridos: todos llegan y pasan por pisos coherentes", () => {
    let completos = 0;

    for (const origin of places) {
      for (const destination of places) {
        const route = campusMap.findRoute(origin.id, destination.id);
        expect(route.nodes.length).toBeGreaterThan(0);
        expect(route.nodes[0].key).toBe(origin.nodeKey);
        expect(route.nodes.at(-1)?.key).toBe(destination.nodeKey);
        expect(route.steps.length).toBeGreaterThan(0);

        const last = route.steps.at(-1)!;
        expect(last.kind).toBe("arrive");
        expect(last.floor).toBe(destination.floor);

        if (origin.id === destination.id) {
          expect(last.text).toBe(`Ya estás en ${destination.name}.`);
        } else {
          expect(last.text.startsWith(`Llegaste a ${destination.name}`)).toBe(
            true,
          );
          for (const step of route.steps) {
            expect(step.text.length).toBeGreaterThan(0);
            expect(step.text).not.toMatch(/^\s|\s$/);
            expect(step.floor).toBeGreaterThanOrEqual(1);
            expect(step.floor).toBeLessThanOrEqual(6);
          }
          // No empieza girando: primero se avanza por el pasillo.
          expect(route.steps[0].text.startsWith("Gira")).toBe(false);
        }

        // Los cambios de piso de la ruta son exactamente los necesarios.
        let floorChanges = 0;
        for (let i = 1; i < route.nodes.length; i += 1) {
          const delta = route.nodes[i].floor - route.nodes[i - 1].floor;
          if (delta !== 0) {
            expect(Math.abs(delta)).toBe(1);
            floorChanges += 1;
          }
        }
        expect(floorChanges).toBe(
          Math.abs(destination.floor - origin.floor),
        );

        // Cada paso de escalera indica bien la dirección y el piso alcanzado.
        for (const step of route.steps) {
          if (step.kind === "stairs") {
            expect(step.fromFloor).toBeDefined();
            const delta = step.floor - step.fromFloor!;
            expect(delta).not.toBe(0);
            const match = step.text.match(
              /^(Sube|Baja) por las escaleras al piso (\d)\.$/,
            );
            expect(match).not.toBeNull();
            expect(match?.[1]).toBe(delta > 0 ? "Sube" : "Baja");
            expect(Number(match?.[2])).toBe(step.floor);
          }
        }

        completos += 1;
      }
    }

    expect(completos).toBe(69 * 69);
  });

  it("encadena escaleras continuas e informa el piso final", () => {
    const route = campusMap.findRoute("p1-recepcion", "p6-salon-607");
    const stairs = route.steps.filter((step) => step.kind === "stairs");
    expect(stairs.length).toBeGreaterThan(0);
    expect(stairs.at(-1)?.floor).toBe(6);
    expect(stairs.at(-1)?.text).toMatch(/piso 6/);
    expect(route.floors).toEqual([1, 2, 3, 4, 5, 6]);
  });
});
