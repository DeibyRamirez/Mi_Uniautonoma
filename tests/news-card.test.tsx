// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import NewsCard from "@/components/news/NewsCard";
import type { NewsItem } from "@/lib/news";

afterEach(cleanup);

const item: NewsItem = {
  id: 1,
  title: "Nueva noticia de la Universidad",
  excerpt: "Resumen breve de la noticia.",
  date: "2026-12-14T10:00:00",
  link: "https://portal.uniautonoma.edu.co/noticia/",
  imageUrl: "https://portal.uniautonoma.edu.co/wp-content/uploads/foto.jpg",
};

describe("NewsCard", () => {
  it("abre la noticia original en una pestaña nueva y de forma segura", () => {
    render(<NewsCard item={item} />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", item.link);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.getAttribute("rel")).toContain("noopener");
    expect(link.getAttribute("rel")).toContain("noreferrer");
  });

  it("muestra título, extracto y fecha", () => {
    render(<NewsCard item={item} />);
    expect(screen.getByText(item.title)).toBeInTheDocument();
    expect(screen.getByText(item.excerpt)).toBeInTheDocument();
    expect(screen.getByText(/2026/)).toBeInTheDocument();
  });
});
