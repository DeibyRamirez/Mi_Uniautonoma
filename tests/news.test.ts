import { describe, expect, it } from "vitest";
import {
  decodeText,
  excerptFromText,
  formatNewsDate,
  mapWordPressPost,
  stripHtml,
} from "@/lib/news";

const samplePost = {
  id: 4841,
  date: "2026-12-14T10:00:00",
  link: "https://portal.uniautonoma.edu.co/noticia-ejemplo/",
  title: { rendered: "Uniautónoma &amp; Unipacífico impulsan la innovación" },
  excerpt: {
    rendered:
      "<p>Más de <strong>200 estudiantes</strong> participaron en la jornada&#8230;</p>\n",
  },
  _embedded: {
    "wp:featuredmedia": [
      {
        source_url:
          "https://portal.uniautonoma.edu.co/wp-content/uploads/2026/12/foto.jpg",
      },
    ],
  },
};

describe("mapeo de noticias de WordPress", () => {
  it("convierte un post en el modelo de la PWA", () => {
    const item = mapWordPressPost(samplePost);
    expect(item).not.toBeNull();
    expect(item?.id).toBe(4841);
    expect(item?.title).toBe(
      "Uniautónoma & Unipacífico impulsan la innovación",
    );
    expect(item?.excerpt).toBe(
      "Más de 200 estudiantes participaron en la jornada…",
    );
    expect(item?.imageUrl).toContain("wp-content/uploads/2026/12/foto.jpg");
    expect(item?.link).toBe(
      "https://portal.uniautonoma.edu.co/noticia-ejemplo/",
    );
  });

  it("tolera publicaciones sin imagen destacada o con datos inválidos", () => {
    const withoutImage = mapWordPressPost({
      ...samplePost,
      _embedded: undefined,
    });
    expect(withoutImage?.imageUrl).toBeNull();
    expect(mapWordPressPost(null)).toBeNull();
    expect(mapWordPressPost({})).toBeNull();
    expect(mapWordPressPost({ ...samplePost, link: "" })).toBeNull();
  });

  it("limpia HTML y acorta extractos largos", () => {
    expect(stripHtml("<p>Hola <b>mundo</b></p>")).toBe("Hola mundo");
    expect(decodeText("<p>Hola&nbsp;<b>mundo</b> &#8230;</p>")).toBe(
      "Hola mundo …",
    );
    const long = "a".repeat(300);
    expect(excerptFromText(long).length).toBeLessThanOrEqual(165);
    expect(excerptFromText(long).endsWith("…")).toBe(true);
  });

  it("formatea la fecha en español corto", () => {
    const formatted = formatNewsDate("2026-12-14T10:00:00");
    expect(formatted).toContain("2026");
    expect(formatted.toLowerCase()).toContain("dic");
    expect(formatNewsDate("no-es-fecha")).toBe("");
  });
});
