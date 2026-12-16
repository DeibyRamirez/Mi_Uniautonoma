// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import MapaView from "@/app/(app)/mapa/MapaView";
import { campusMap } from "@/lib/campus-map";

afterEach(cleanup);

function renderMap(
  originId = campusMap.defaultOriginId,
  destinationId = campusMap.defaultDestinationId,
) {
  return render(
    <MapaView
      initialOriginId={originId}
      initialDestinationId={destinationId}
    />,
  );
}

describe("MapaView", () => {
  it("muestra los 69 sitios agrupados por piso en ambos selectores", () => {
    renderMap();
    const origin = screen.getByRole("combobox", { name: /Estoy en/ });
    const destination = screen.getByRole("combobox", { name: /Voy a/ });

    expect(within(origin).getAllByRole("option")).toHaveLength(69);
    expect(within(destination).getAllByRole("option")).toHaveLength(69);
    expect(origin).toHaveValue("p1-recepcion");
    expect(destination).toHaveValue("p2-salon-201");

    const groups = within(origin).getAllByRole("group");
    expect(groups.map((group) => group.getAttribute("label"))).toEqual([
      "Piso 1",
      "Piso 2",
      "Piso 3",
      "Piso 4",
      "Piso 5",
      "Piso 6",
    ]);
    expect(
      within(destination).queryByRole("option", { name: "Oficina 2-1" }),
    ).toBeInTheDocument();
  });

  it("calcula la ruta inicial con escaleras y llegada, y muestra el plano de origen", () => {
    renderMap();

    expect(
      screen.getByRole("heading", { name: "Plano del piso 1" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "Plano del piso 1" }),
    ).toBeInTheDocument();

    const steps = screen.getByRole("list", { name: "Pasos del recorrido" });
    expect(within(steps).getAllByRole("listitem").length).toBeGreaterThan(1);
    expect(
      within(steps).getByRole("button", {
        name: /Sube por las escaleras al piso 2/,
      }),
    ).toBeInTheDocument();
    expect(
      within(steps).getByText(/^Llegaste a Salón 201/),
    ).toBeInTheDocument();
  });

  it("permite ver la llegada y navegar entre pisos", () => {
    renderMap();

    const mapCard = screen
      .getByRole("heading", { name: "Plano del piso 1" })
      .closest("section")!;

    fireEvent.click(
      within(mapCard).getByRole("button", {
        name: /Ver llegada · Piso 2/,
      }),
    );

    expect(
      screen.getByRole("heading", { name: "Plano del piso 2" }),
    ).toBeInTheDocument();
    const svg = screen.getByRole("img", { name: "Plano del piso 2" });
    const titles = Array.from(svg.querySelectorAll("title")).map(
      (node) => node.textContent,
    );
    expect(titles).toContain("Destino: Salón 201");
    expect(titles).toContain("Escaleras desde el piso 1");

    fireEvent.click(
      screen.getByRole("button", { name: /Piso 1 \(en la ruta\)/ }),
    );
    expect(
      screen.getByRole("heading", { name: "Plano del piso 1" }),
    ).toBeInTheDocument();
    const svg1 = screen.getByRole("img", { name: "Plano del piso 1" });
    const titles1 = Array.from(svg1.querySelectorAll("title")).map(
      (node) => node.textContent,
    );
    expect(titles1).toContain("Origen: Recepción");
  });

  it("actualiza la ruta al cambiar origen y destino", () => {
    renderMap();
    const origin = screen.getByRole("combobox", { name: /Estoy en/ });
    const destination = screen.getByRole("combobox", { name: /Voy a/ });

    fireEvent.change(origin, { target: { value: "p3-salon-305" } });
    expect(
      screen.getByRole("heading", { name: "Plano del piso 3" }),
    ).toBeInTheDocument();
    const steps = screen.getByRole("list", { name: "Pasos del recorrido" });
    expect(
      within(steps).getByText(/^Llegaste a Salón 201/),
    ).toBeInTheDocument();

    fireEvent.change(destination, { target: { value: "p3-salon-306" } });
    expect(
      within(steps).getByText(/^Llegaste a Salón 306/),
    ).toBeInTheDocument();
    expect(
      within(steps).queryByRole("button", { name: /escaleras/i }),
    ).not.toBeInTheDocument();
  });

  it("intercambia origen y destino y cambia al piso del nuevo origen", () => {
    renderMap();
    fireEvent.click(
      screen.getByRole("button", {
        name: "Intercambiar origen y destino",
      }),
    );

    expect(screen.getByRole("combobox", { name: /Estoy en/ })).toHaveValue(
      "p2-salon-201",
    );
    expect(screen.getByRole("combobox", { name: /Voy a/ })).toHaveValue(
      "p1-recepcion",
    );
    expect(
      screen.getByRole("heading", { name: "Plano del piso 2" }),
    ).toBeInTheDocument();
    const steps = screen.getByRole("list", { name: "Pasos del recorrido" });
    expect(
      within(steps).getByRole("button", { name: /Baja por las escaleras al piso 1/ }),
    ).toBeInTheDocument();
  });

  it("muestra 'Ya estás en' cuando origen y destino son el mismo sitio", () => {
    renderMap("p1-recepcion", "p1-recepcion");
    expect(screen.getByText("Ya estás en Recepción.")).toBeInTheDocument();
    const steps = screen.getByRole("list", { name: "Pasos del recorrido" });
    expect(within(steps).getAllByRole("listitem")).toHaveLength(1);
  });

  it("hace zoom, centra y restablece la vista del plano", () => {
    renderMap();
    const svg = screen.getByRole("img", { name: "Plano del piso 1" });
    const initialViewBox = svg.getAttribute("viewBox");

    fireEvent.click(screen.getByRole("button", { name: "Acercar mapa" }));
    const zoomedViewBox = svg.getAttribute("viewBox");
    expect(zoomedViewBox).not.toBe(initialViewBox);

    const initialWidth = Number(initialViewBox!.split(" ")[2]);
    const zoomedWidth = Number(zoomedViewBox!.split(" ")[2]);
    expect(zoomedWidth).toBeLessThan(initialWidth);

    fireEvent.click(screen.getByRole("button", { name: "Alejar mapa" }));
    expect(svg.getAttribute("viewBox")).toBe(initialViewBox);

    fireEvent.click(screen.getByRole("button", { name: "Acercar mapa" }));
    fireEvent.click(screen.getByRole("button", { name: "Centrar recorrido" }));
    expect(svg.getAttribute("viewBox")).toBe(initialViewBox);
  });

  it("sincroniza origen y destino en la URL con slugs estables", () => {
    renderMap();
    expect(window.location.search).toContain("origen=p1-recepcion");
    expect(window.location.search).toContain("destino=p2-salon-201");

    fireEvent.change(screen.getByRole("combobox", { name: /Voy a/ }), {
      target: { value: "p5-sala-ti-4" },
    });
    expect(window.location.search).toContain("destino=p5-sala-ti-4");
  });

  it("acepta parámetros iniciales con identificadores antiguos ya resueltos", () => {
    const legacyDestination = campusMap.resolvePlaceId("2-Salón 202");
    expect(legacyDestination?.id).toBe("p2-salon-202");
    renderMap(campusMap.defaultOriginId, legacyDestination!.id);
    expect(screen.getByRole("combobox", { name: /Voy a/ })).toHaveValue(
      "p2-salon-202",
    );
  });
});
