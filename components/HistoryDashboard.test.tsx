import { expect, test, describe, mock, beforeEach, afterEach } from "bun:test";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import HistoryDashboard from "./HistoryDashboard";
import { translations } from "../translations";
import { AuditHistoryItem } from "../types";

const mockHistory: AuditHistoryItem[] = [
  {
    boeId: "BOE-A-2024-1001",
    title: "Real Decreto 1/2024 de Transparencia Digital",
    publicationDate: "2023-11-14",
    department: "MINISTERIO DE CIENCIA",
    audit: {
      nivel_transparencia: 85,
      resumen_ciudadano: "Regulación de transparencia",
      analisis_critico: "Buen nivel de apertura",
      resumen_tweet: "Transparencia alta",
      banderas_rojas: [],
      vencedores_vencidos: { ganadores: [], perdedores: [] },
      comunidad_autonoma: "Estatal",
      tipologia: "Real Decreto",
    },
    timestamp: 1700000000000,
  },
  {
    boeId: "BOE-A-2024-2002",
    title: "Resolución de Contratación Opaca",
    publicationDate: "2024-03-08",
    department: "Ministerio de Justicia",
    audit: {
      nivel_transparencia: 20,
      resumen_ciudadano: "Adjudicación sin concurso",
      analisis_critico: "Opacidad crítica",
      resumen_tweet: "Opaco",
      banderas_rojas: ["Falta de licitación"],
      vencedores_vencidos: { ganadores: [], perdedores: [] },
      comunidad_autonoma: "Madrid",
      tipologia: "Resolución, contratación",
    },
    timestamp: 1710000000000,
  },
];

describe("HistoryDashboard Component", () => {
  const onImportMock = mock();

  beforeEach(() => {
    cleanup();
    onImportMock.mockClear();
  });

  afterEach(() => {
    cleanup();
    mock.restore();
  });

  test("renders list of audit history items", () => {
    render(
      <MemoryRouter initialEntries={["/history"]}>
        <HistoryDashboard
          history={mockHistory}
          onImport={onImportMock}
          lang="es"
          isLoggedIn={false}
        />
      </MemoryRouter>
    );

    expect(screen.getByText("BOE-A-2024-1001")).toBeDefined();
    expect(screen.getByText("Real Decreto 1/2024 de Transparencia Digital")).toBeDefined();
    expect(screen.getByText("BOE-A-2024-2002")).toBeDefined();
    expect(screen.getByText("Resolución de Contratación Opaca")).toBeDefined();
  });

  test("filters items by search term", () => {
    render(
      <MemoryRouter initialEntries={["/history"]}>
        <HistoryDashboard
          history={mockHistory}
          onImport={onImportMock}
          lang="es"
          isLoggedIn={false}
        />
      </MemoryRouter>
    );

    const searchInput = screen.getByRole("textbox", { name: translations.es.historySearchPlaceholder });
    for (const value of ["Contratación", "CONTRATACION", "boe-a-2024-2002", "  ADJUDICACION SIN CONCURSO  "]) {
      fireEvent.change(searchInput, { target: { value } });

      expect(screen.queryByText("Real Decreto 1/2024 de Transparencia Digital")).toBeNull();
      expect(screen.getByText("Resolución de Contratación Opaca")).toBeDefined();
    }
  });

  test("filters items by URL search params", () => {
    render(
      <MemoryRouter initialEntries={["/history?min=0&max=33&tags=Madrid"]}>
        <HistoryDashboard
          history={mockHistory}
          onImport={onImportMock}
          lang="es"
          isLoggedIn={false}
        />
      </MemoryRouter>
    );

    // Only BOE-A-2024-2002 (transparency 20) should be visible
    expect(screen.queryByText("Real Decreto 1/2024 de Transparencia Digital")).toBeNull();
    expect(screen.getByText("Resolución de Contratación Opaca")).toBeDefined();
  });

  test("reopens a shared search and shares changes to its filters", () => {
    render(
      <MemoryRouter initialEntries={["/history?q=CONTRATACION+OPACA&min=10&max=85&tag=Resoluci%C3%B3n%2C+contrataci%C3%B3n&utm_source=test"]}>
        <HistoryDashboard history={mockHistory} lang="es" />
      </MemoryRouter>
    );

    const searchInput = screen.getByRole<HTMLInputElement>("textbox", { name: translations.es.historySearchPlaceholder });
    expect(searchInput.value).toBe("CONTRATACION OPACA");
    expect(screen.queryByText("BOE-A-2024-1001")).toBeNull();
    expect(screen.getByText("BOE-A-2024-2002")).toBeDefined();

    fireEvent.change(searchInput, { target: { value: "Resolución" } });
    fireEvent.click(screen.getByText(translations.es.shareHistory));
    const share = new URL(screen.getByRole("link", { name: translations.es.shareLinkedIn }).getAttribute("href")!);
    const target = new URL(share.searchParams.get("url")!);
    expect(target.origin + target.pathname).toBe("https://radarboe.es/history");
    expect(Object.fromEntries(target.searchParams)).toEqual({ q: "Resolución", min: "10", max: "85", tag: "Resolución, contratación" });
  });

  test("renders empty state message when no items match filters", () => {
    render(
      <MemoryRouter initialEntries={["/history"]}>
        <HistoryDashboard
          history={mockHistory}
          onImport={onImportMock}
          lang="es"
          isLoggedIn={false}
        />
      </MemoryRouter>
    );

    const searchInput = screen.getByRole("textbox", { name: translations.es.historySearchPlaceholder });
    fireEvent.change(searchInput, { target: { value: "Inexistente" } });

    expect(screen.getByText(translations.es.noAuditsFound)).toBeDefined();
  });

  test("restores and shares official publication filters", () => {
    const params = new URLSearchParams({ from: "2024-03-01", to: "2024-03-31", department: "MINISTERIO DE JUSTICIA" });
    render(
      <MemoryRouter initialEntries={[`/history?${params}`]}>
        <HistoryDashboard history={mockHistory} lang="es" />
      </MemoryRouter>
    );

    expect(screen.getByLabelText<HTMLInputElement>(translations.es.publicationFrom).value).toBe("2024-03-01");
    expect(screen.getByLabelText<HTMLSelectElement>(translations.es.publicationDepartment).value).toBe("ministerio de justicia");
    expect(screen.queryByText("BOE-A-2024-1001")).toBeNull();
    expect(screen.getByText("BOE-A-2024-2002")).toBeDefined();
    fireEvent.click(screen.getByText(translations.es.shareHistory));
    const share = new URL(screen.getByRole("link", { name: translations.es.shareLinkedIn }).getAttribute("href")!);
    expect(new URL(share.searchParams.get("url")!).searchParams.toString()).toBe(params.toString());

    fireEvent.change(screen.getByLabelText(translations.es.publicationTo), { target: { value: "2024-03-07" } });
    expect(screen.queryByText("BOE-A-2024-2002")).toBeNull();
  });
});
