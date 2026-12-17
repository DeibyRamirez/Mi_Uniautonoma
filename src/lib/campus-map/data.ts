/**
 * Planta física de la sede principal (datos migrados de
 * `data_infraestructura/mapa-sede.html`).
 *
 * Coordenadas en píxeles de los planos originales (1152×864).
 * Los nombres marcados con `pending: true` son provisionales: hay que
 * confirmarlos en la sede (oficinas repetidas, nombres truncados y escaleras).
 */
export type Point = [x: number, y: number];
export type Rect = [x1: number, y1: number, x2: number, y2: number];

export interface PlaceSeed {
  /** Identificador estable para enlaces: /mapa?origen=p1-recepcion */
  id: string;
  /** Identificador que usaba el HTML original; se acepta como alias. */
  legacyId: string;
  name: string;
  /** Nombre o ubicación provisional por confirmar en la sede. */
  pending: boolean;
  rect: Rect;
  door: Point;
}

export interface FloorSeed {
  floor: number;
  /** Líneas de pasillo en formato "x,y x,y ...". */
  corridors: string[];
  places: PlaceSeed[];
}

export const FLOORS: FloorSeed[] = [
  {
    floor: 1,
    corridors: [
      "540,187 610,187 610,355",
      "400,355 462,355 610,355 910,355 910,555 910,600",
      "80,385 400,385",
      "80,269 400,269 462,269 462,355",
      "400,355 400,385 400,505 400,555 910,555",
      "190,505 400,505",
      "890,660 890,600 910,600 1000,600",
    ],
    places: [
      { id: "p1-salon-107", legacyId: "1-Salón 107", name: "Salón 107", pending: false, rect: [68, 288, 215, 360], door: [195, 385] },
      { id: "p1-salon-102", legacyId: "1-Salón 102", name: "Salón 102", pending: false, rect: [222, 288, 370, 360], door: [350, 363] },
      { id: "p1-salon-103", legacyId: "1-Salón 103", name: "Salón 103", pending: false, rect: [68, 410, 165, 480], door: [145, 408] },
      { id: "p1-salon-104", legacyId: "1-Salón 104", name: "Salón 104", pending: false, rect: [171, 410, 268, 480], door: [248, 408] },
      { id: "p1-salon-105", legacyId: "1-Salón 105", name: "Salón 105", pending: false, rect: [274, 410, 370, 480], door: [350, 408] },
      { id: "p1-biblioteca", legacyId: "1-Biblioteca", name: "Biblioteca", pending: false, rect: [68, 167, 483, 250], door: [462, 253] },
      { id: "p1-oficina-1-1", legacyId: "1-Oficina", name: "Enfermería", pending: true, rect: [490, 251, 582, 328], door: [586, 310] },
      { id: "p1-bano-m", legacyId: "1-Baño M", name: "Baño Mujeres", pending: false, rect: [638, 167, 769, 245], door: [634, 225] },
      { id: "p1-bano-h", legacyId: "1-Baño H", name: "Baño Hombres", pending: false, rect: [638, 251, 769, 328], door: [634, 275] },
      { id: "p1-cafeteria", legacyId: "1-Cafetería", name: "Cafetería", pending: false, rect: [777, 167, 1084, 300], door: [805, 303] },
      { id: "p1-salon-101", legacyId: "1-Salón 101", name: "Salón 101", pending: false, rect: [953, 305, 1084, 383], door: [949, 365] },
      { id: "p1-salon-100", legacyId: "1-Salón 100", name: "Salón 100", pending: false, rect: [953, 390, 1084, 468], door: [949, 408] },
      { id: "p1-oficina-1-2", legacyId: "1-Oficina 2", name: "Admisiones", pending: true, rect: [953, 475, 1084, 549], door: [949, 530] },
      { id: "p1-cafeteria-central", legacyId: "1-Cafetería central", name: "Cafetería central", pending: false, rect: [429, 386, 811, 478], door: [610, 383] },
      { id: "p1-auditorio", legacyId: "1-Auditorio", name: "Auditorio", pending: false, rect: [68, 590, 811, 708], door: [775, 587] },
      { id: "p1-recepcion", legacyId: "1-Recepción", name: "Recepción/Ingreso", pending: false, rect: [818, 628, 1084, 708], door: [890, 660] },
    ],
  },
  {
    floor: 2,
    corridors: [
      "418,290 418,320 418,495 418,553",
      "418,320 595,320 912,320 912,553",
      "595,320 595,290",
      "80,553 297,553 418,553 912,553 1030,553",
      "297,553 297,630",
      "90,495 418,495",
    ],
    places: [
      { id: "p2-salon-201", legacyId: "2-Salón 201", name: "Salón 201", pending: false, rect: [68, 358, 144, 468], door: [125, 470] },
      { id: "p2-salon-202", legacyId: "2-Salón 202", name: "Salón 202", pending: false, rect: [151, 358, 226, 468], door: [207, 470] },
      { id: "p2-salon-203", legacyId: "2-Salón 203", name: "Salón 203", pending: false, rect: [233, 358, 309, 468], door: [290, 470] },
      { id: "p2-salon-204", legacyId: "2-Salón 204", name: "Salón 204", pending: false, rect: [315, 358, 390, 468], door: [372, 470] },
      { id: "p2-comunicaciones", legacyId: "2-Comunicaciones", name: "Comunicaciones", pending: true, rect: [68, 590, 203, 647], door: [215, 605] },
      { id: "p2-salon-2-1", legacyId: "2-Salón 2-1", name: "Salón 2-1", pending: false, rect: [68, 648, 203, 708], door: [215, 645] },
      { id: "p2-salon-2-2", legacyId: "2-Salón 2", name: "Salón", pending: true, rect: [210, 653, 386, 708], door: [230, 650] },
      { id: "p2-sala-de-profesores-p", legacyId: "2-Sala de profesores P", name: "Sala de profesores", pending: true, rect: [393, 590, 572, 708], door: [390, 610] },
      { id: "p2-sala-de-juntas", legacyId: "2-Sala de juntas", name: "Sala de juntas", pending: false, rect: [579, 590, 738, 708], door: [600, 587] },
      { id: "p2-oficina-2-1", legacyId: "2-Oficina", name: "Oficina 2-1", pending: true, rect: [745, 590, 908, 708], door: [765, 587] },
      { id: "p2-oficina-2-2", legacyId: "2-Oficina 2", name: "Oficina 2-2", pending: true, rect: [915, 590, 1084, 708], door: [937, 587] },
      { id: "p2-oficinas", legacyId: "2-Oficinas", name: "Oficinas", pending: false, rect: [953, 424, 1084, 510], door: [949, 492] },
      { id: "p2-oficina-2-3", legacyId: "2-Oficina 3", name: "Oficina 2-3", pending: true, rect: [953, 333, 1084, 417], door: [949, 375] },
      { id: "p2-oficina-2-4", legacyId: "2-Oficina 4", name: "Oficina 2-4", pending: true, rect: [953, 150, 1084, 326], door: [949, 308] },
      { id: "p2-oficina-2-5", legacyId: "2-Oficina 5", name: "Oficina 2-5", pending: true, rect: [815, 201, 945, 287], door: [820, 290] },
      { id: "p2-profes", legacyId: "2-Profes", name: "Sala de profesores", pending: true, rect: [623, 201, 808, 287], door: [790, 290] },
      { id: "p2-oficina-patio", legacyId: "2-Oficina patio", name: "Oficina patio", pending: false, rect: [447, 354, 571, 442], door: [550, 350] },
    ],
  },
  {
    floor: 3,
    corridors: [
      "130,480 665,480 765,480 765,560",
      "665,480 665,545",
    ],
    places: [
      { id: "p3-salon-301", legacyId: "3-Salón 301", name: "Salón 301", pending: false, rect: [135, 244, 285, 425], door: [262, 428] },
      { id: "p3-salon-302", legacyId: "3-Salón 302", name: "Salón 302", pending: false, rect: [294, 244, 444, 425], door: [420, 428] },
      { id: "p3-salon-303", legacyId: "3-Salón 303", name: "Salón 303", pending: false, rect: [453, 244, 603, 425], door: [580, 428] },
      { id: "p3-palomera", legacyId: "3-Palomera", name: "Palomera", pending: false, rect: [612, 244, 808, 425], door: [790, 428] },
      { id: "p3-salon-304", legacyId: "3-Salón 304", name: "Salón 304", pending: false, rect: [135, 535, 285, 705], door: [262, 532] },
      { id: "p3-salon-305", legacyId: "3-Salón 305", name: "Salón 305", pending: false, rect: [294, 535, 444, 705], door: [420, 532] },
      { id: "p3-salon-306", legacyId: "3-Salón 306", name: "Salón 306", pending: false, rect: [453, 535, 603, 705], door: [580, 532] },
      { id: "p3-bano-m", legacyId: "3-Baño M", name: "Baño Mujeres", pending: false, rect: [817, 358, 1070, 527], door: [813, 500] },
      { id: "p3-bano-h", legacyId: "3-Baño H", name: "Baño Hombres", pending: false, rect: [817, 535, 1070, 705], door: [813, 558] },
      { id: "p3-acceso-area", legacyId: "3-Acceso área", name: "Acceso área", pending: true, rect: [47, 433, 126, 527], door: [130, 480] },
    ],
  },
  {
    floor: 4,
    corridors: ["380,720 380,277 832,277 832,210"],
    places: [
      { id: "p4-salon-401", legacyId: "4-Salón 401", name: "Salón 401", pending: false, rect: [82, 182, 318, 350], door: [322, 325] },
      { id: "p4-salon-402", legacyId: "4-Salón 402", name: "Salón 402", pending: false, rect: [82, 357, 318, 468], door: [322, 445] },
      { id: "p4-salon-403", legacyId: "4-Salón 403", name: "Salón 403", pending: false, rect: [82, 476, 318, 586], door: [322, 562] },
      { id: "p4-salon-404", legacyId: "4-Salón 404", name: "Salón 404", pending: false, rect: [82, 594, 318, 705], door: [322, 620] },
      { id: "p4-oficina-administrativa", legacyId: "4-Oficina administrativa", name: "Oficina administrativa", pending: false, rect: [327, 182, 483, 272], door: [350, 274] },
      { id: "p4-salon-405", legacyId: "4-Salón 405", name: "Salón 405", pending: false, rect: [443, 348, 586, 528], door: [468, 345] },
      { id: "p4-salon-406", legacyId: "4-Salón 406", name: "Salón 406", pending: false, rect: [593, 348, 733, 528], door: [618, 345] },
      { id: "p4-salon-407", legacyId: "4-Salón 407", name: "Salón 407", pending: false, rect: [740, 348, 880, 528], door: [765, 345] },
      { id: "p4-salon-408", legacyId: "4-Salón 408", name: "Salón 408", pending: false, rect: [887, 182, 1070, 528], door: [883, 210] },
    ],
  },
  {
    floor: 5,
    corridors: [
      "90,457 650,457 795,457 873,457",
      "650,540 650,457",
      "795,457 795,360",
    ],
    places: [
      { id: "p5-salon-501", legacyId: "5-Salón 501", name: "Salón 501", pending: false, rect: [82, 182, 256, 405], door: [230, 408] },
      { id: "p5-salon-502", legacyId: "5-Salón 502", name: "Salón 502", pending: false, rect: [263, 182, 437, 405], door: [410, 408] },
      { id: "p5-salon-503", legacyId: "5-Salón 503", name: "Salón 503", pending: false, rect: [444, 182, 617, 405], door: [468, 408] },
      { id: "p5-salon-504", legacyId: "5-Salón 504", name: "Salón 504", pending: false, rect: [82, 510, 256, 715], door: [230, 510] },
      { id: "p5-salon-505", legacyId: "5-Salón 505", name: "Salón 505", pending: false, rect: [263, 510, 437, 715], door: [410, 510] },
      { id: "p5-salon-506", legacyId: "5-Salón 506", name: "Salón 506", pending: false, rect: [444, 510, 617, 715], door: [468, 510] },
      { id: "p5-sala-ti-1", legacyId: "5-Sala TI 1", name: "Sala TI 1", pending: false, rect: [625, 182, 823, 348], door: [795, 350] },
      { id: "p5-sala-ti-2", legacyId: "5-Sala TI 2", name: "Sala TI 2", pending: false, rect: [831, 182, 1070, 348], door: [855, 350] },
      { id: "p5-sala-ti-3", legacyId: "5-Sala TI 3", name: "Sala TI 3", pending: false, rect: [893, 356, 1070, 523], door: [890, 380] },
      { id: "p5-sala-ti-4", legacyId: "5-Sala TI 4", name: "Sala TI 4", pending: false, rect: [832, 531, 1070, 715], door: [855, 528] },
    ],
  },
  {
    floor: 6,
    corridors: ["380,720 380,277 832,277 832,210"],
    places: [
      { id: "p6-salon-601", legacyId: "6-Salón 601", name: "Salón 601", pending: false, rect: [82, 180, 320, 350], door: [322, 325] },
      { id: "p6-salon-602", legacyId: "6-Salón 602", name: "Salón 602", pending: false, rect: [82, 357, 320, 527], door: [322, 505] },
      { id: "p6-salon-603", legacyId: "6-Salón 603", name: "Salón 603", pending: false, rect: [82, 535, 320, 705], door: [322, 565] },
      { id: "p6-salon-604", legacyId: "6-Salón 604", name: "Salón 604", pending: false, rect: [443, 348, 586, 528], door: [468, 345] },
      { id: "p6-salon-605", legacyId: "6-Salón 605", name: "Salón 605", pending: false, rect: [593, 348, 733, 528], door: [618, 345] },
      { id: "p6-salon-606", legacyId: "6-Salón 606", name: "Salón 606", pending: false, rect: [740, 348, 880, 528], door: [765, 345] },
      { id: "p6-salon-607", legacyId: "6-Salón 607", name: "Salón 607", pending: false, rect: [887, 182, 1070, 528], door: [883, 210] },
    ],
  },
];

/**
 * Conexiones entre escaleras (piso:x,y del extremo en cada piso).
 * SUPUESTO heredado del HTML original: verificar en el edificio qué escalera
 * conecta realmente con cuál antes de dar por validado el recorrido.
 */
export const STAIR_LINKS: ReadonlyArray<readonly [string, string]> = [
  ["1:1000,600", "2:1030,553"],
  ["1:540,187", "2:418,290"],
  ["2:595,290", "3:665,545"],
  ["3:665,545", "4:380,720"],
  ["4:380,720", "5:650,540"],
  ["5:650,540", "6:380,720"],
];

/** Peso de un tramo de escaleras en píxeles (heredado del original). */
export const STAIR_WEIGHT = 200;

export const DEFAULT_ORIGIN_ID = "p1-recepcion";
export const DEFAULT_DESTINATION_ID = "p2-salon-201";

export const PENDING_NOTE =
  "Datos preliminares: los nombres y ubicaciones de algunos espacios y las conexiones de escaleras están por confirmar en la sede.";
