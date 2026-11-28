import { expect, test, describe, spyOn, mock, beforeEach, afterEach } from "bun:test";
import React from "react";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import AuditDashboard from "./AuditDashboard";
import { translations } from "../translations";
import { BOEAuditResponse } from "../types";
import * as twitterService from "../services/twitterService";

// Mock recharts
mock.module("recharts", () => ({
  ResponsiveContainer: ({ children }: any) => <div>{children}</div>,
  PieChart: ({ children }: any) => <div>{children}</div>,
  Pie: ({ children }: any) => <div>{children}</div>,
  Cell: () => <div />,
  Tooltip: () => <div />,
}));

describe("AuditDashboard Component - Error Paths", () => {
  let consoleErrorMock: any;
  let alertMock: any;

  beforeEach(() => {
    consoleErrorMock = mock();
    alertMock = mock();
    global.console.error = consoleErrorMock;
    global.alert = alertMock;
  });

  afterEach(() => {
    cleanup();
    mock.restore();
  });

  test("links the official excerpt only to its published finding and revision", () => {
    const finding = "Justificación críptica y vaga (circunstancias de gestión)";
    const data: BOEAuditResponse = {
      nivel_transparencia: 4,
      resumen_ciudadano: "Resumen de la resolución",
      analisis_critico: "Análisis de la prórroga",
      resumen_tweet: "",
      banderas_rojas: ["Otro hallazgo", finding],
      vencedores_vencidos: { ganadores: [], perdedores: [] },
    };
    const props = { data, boeId: "BOE-A-2026-25038", title: "Resolución", lang: "es" as const };
    const timestamp = 1795852906395;
    const { rerender } = render(<AuditDashboard {...props} timestamp={timestamp} />);

    const linkName = /Cita del BOE.*tercer párrafo/;
    const sourceLink = screen.getByRole("link", { name: linkName });
    expect(sourceLink.getAttribute("href")).toBe("https://www.boe.es/buscar/doc.php?id=BOE-A-2026-25038");
    expect(sourceLink.closest("li")?.textContent).toContain(finding);
    expect(sourceLink.closest("li")?.querySelector("blockquote")?.textContent).toContain("circunstancias de gestión");
    expect(screen.getByText(translations.es.transparencyDesc)).toBeDefined();

    rerender(<AuditDashboard {...props} timestamp={timestamp + 1} />);
    expect(screen.queryByRole("link", { name: linkName })).toBeNull();
    expect(screen.getByText(finding)).toBeDefined();

    rerender(<AuditDashboard {...props} timestamp={timestamp} data={{ ...data, banderas_rojas: ["Hallazgo revisado"] }} />);
    expect(screen.queryByRole("link", { name: linkName })).toBeNull();
    expect(screen.getByText("Hallazgo revisado")).toBeDefined();

    rerender(<AuditDashboard {...props} timestamp={timestamp} isPublished={false} />);
    expect(screen.queryByRole("link", { name: linkName })).toBeNull();
  });

  test("handles error when postTweet fails", async () => {
    const mockData: BOEAuditResponse = {
      nivel_transparencia: 50,
      resumen_ciudadano: "Resumen test",
      analisis_critico: "Analisis test",
      resumen_tweet: "Tweet test",
      banderas_rojas: ["Bandera 1"],
      vencedores_vencidos: {
        ganadores: ["Ganador"],
        perdedores: ["Perdedor"],
      },
      comunidad_autonoma: "Madrid",
      tipologia: "Decreto",
      tweet_sent: false,
    };

    const postTweetSpy = spyOn(twitterService, "postTweet").mockRejectedValueOnce(
      new Error("Network failure")
    );
    const saveAudit = mock(async () => {});

    render(
      <AuditDashboard
        data={mockData}
        boeId="BOE-TEST-123"
        title="Test Title"
        lang="es"
        isLoggedIn={true}
        onSave={saveAudit}
      />
    );

    const postTweetButton = screen.getByText(translations.es.postTweet);
    fireEvent.click(postTweetButton);

    await waitFor(() => {
      expect(postTweetSpy).toHaveBeenCalled();
    });

    expect(consoleErrorMock).toHaveBeenCalled();
    expect(alertMock).toHaveBeenCalledWith("Error posting tweet: Network failure");
    expect(saveAudit).not.toHaveBeenCalled();

    postTweetSpy.mockRestore();
  });

  test("renders citizen feedback and registers vote", () => {
    const mockData: BOEAuditResponse = {
      nivel_transparencia: 40,
      resumen_ciudadano: "Resumen test",
      analisis_critico: "Analisis test",
      resumen_tweet: "Tweet test",
      banderas_rojas: ["Bandera 1"],
      vencedores_vencidos: {
        ganadores: ["Ganador"],
        perdedores: ["Perdedor"],
      },
      comunidad_autonoma: "Madrid",
      tipologia: "Decreto",
      tweet_sent: false,
    };

    render(
      <AuditDashboard
        data={mockData}
        boeId="BOE-ENGAGE-1"
        title="Test Title"
        lang="es"
      />
    );

    expect(screen.getByText(translations.es.citizenFeedback)).toBeDefined();
    const clearBtn = screen.getByText(translations.es.feedbackClear);
    fireEvent.click(clearBtn);

    expect(screen.getByText(translations.es.feedbackThanks)).toBeDefined();
    expect(window.localStorage.getItem("boe_vote_BOE-ENGAGE-1")).toBe("clear");
  });

  test("copies the published audit link and handles clipboard rejection", async () => {
    const writeTextMock = spyOn(navigator.clipboard, "writeText")
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error("Clipboard unavailable"));

    const mockData: BOEAuditResponse = {
      nivel_transparencia: 40,
      resumen_ciudadano: "Resumen test",
      analisis_critico: "Analisis test",
      resumen_tweet: "Tweet test",
      banderas_rojas: ["Bandera 1"],
      vencedores_vencidos: {
        ganadores: ["Ganador"],
        perdedores: ["Perdedor"],
      },
      comunidad_autonoma: "Madrid",
      tipologia: "Decreto",
      tweet_sent: false,
    };

    render(
      <AuditDashboard
        data={mockData}
        boeId="BOE-ENGAGE-2"
        title="Test Title"
        lang="es"
      />
    );

    fireEvent.click(screen.getByText(translations.es.shareAudit));
    const copyBtn = screen.getByRole("button", { name: translations.es.copyDirectLink });
    fireEvent.click(copyBtn);

    expect(writeTextMock).toHaveBeenCalledWith("https://radarboe.es/audit/BOE-ENGAGE-2");
    expect(await screen.findByText(translations.es.linkCopied)).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: translations.es.copyShareMessage }));
    const manualField = await screen.findByRole<HTMLTextAreaElement>("textbox", { name: translations.es.shareCopyManually });
    expect(manualField.value).toBe(
      "BOE-ENGAGE-2 · Radar BOE · 40 % de transparencia\nTest Title\n\nResumen test\n\nhttps://radarboe.es/audit/BOE-ENGAGE-2"
    );
    expect(screen.queryByText(translations.es.shareMessageCopied)).toBeNull();
  });

  test("offers JSON export for an unpublished audit", () => {
    render(
      <AuditDashboard
        data={{
          nivel_transparencia: 40,
          resumen_ciudadano: "Resumen test",
          analisis_critico: "Análisis test",
          resumen_tweet: "Tweet test",
          banderas_rojas: [],
          vencedores_vencidos: { ganadores: [], perdedores: [] },
        }}
        boeId="BOE-A-2026-101"
        title="Test Title"
        lang="es"
        isPublished={false}
        isLoggedIn={true}
        onSave={mock(async () => {})}
      />
    );

    expect(screen.getByRole("button", { name: translations.es.downloadJson })).toBeDefined();
    expect(screen.queryByText(translations.es.shareAudit)).toBeNull();
    expect(screen.queryByRole("button", { name: translations.es.postTweet })).toBeNull();
  });

  test("renders related audits when history is provided", () => {
    const mockData: BOEAuditResponse = {
      nivel_transparencia: 40,
      resumen_ciudadano: "Resumen test",
      analisis_critico: "Analisis test",
      resumen_tweet: "Tweet test",
      banderas_rojas: ["Bandera 1"],
      vencedores_vencidos: {
        ganadores: ["Ganador"],
        perdedores: ["Perdedor"],
      },
      comunidad_autonoma: "Madrid",
      tipologia: "Decreto",
      tweet_sent: false,
    };

    const mockHistory = [
      {
        boeId: "BOE-ENGAGE-3",
        title: "Current doc",
        timestamp: Date.now(),
        audit: mockData,
      },
      {
        boeId: "BOE-RELATED-1",
        title: "Relacionada Ley Sanidad",
        timestamp: Date.now(),
        audit: { ...mockData, nivel_transparencia: 15 },
      },
    ];

    render(
      <AuditDashboard
        data={mockData}
        boeId="BOE-ENGAGE-3"
        title="Current doc"
        lang="es"
        history={mockHistory}
      />
    );

    expect(screen.getByText(translations.es.relatedAudits)).toBeDefined();
    expect(screen.getByText("Relacionada Ley Sanidad")).toBeDefined();
  });

  test("resets citizen feedback when navigating to another boeId", () => {
    const mockData: BOEAuditResponse = {
      nivel_transparencia: 40,
      resumen_ciudadano: "Resumen test",
      analisis_critico: "Analisis test",
      resumen_tweet: "Tweet test",
      banderas_rojas: ["Bandera 1"],
      vencedores_vencidos: {
        ganadores: ["Ganador"],
        perdedores: ["Perdedor"],
      },
      comunidad_autonoma: "Madrid",
      tipologia: "Decreto",
      tweet_sent: false,
    };

    const { rerender } = render(
      <AuditDashboard
        data={mockData}
        boeId="BOE-VOTE-A"
        title="Doc A"
        lang="es"
      />
    );

    // Vote on Doc A
    fireEvent.click(screen.getByText(translations.es.feedbackClear));
    expect(screen.getByText(translations.es.feedbackThanks)).toBeDefined();

    // Rerender with Doc B (which has no vote yet)
    rerender(
      <AuditDashboard
        data={mockData}
        boeId="BOE-VOTE-B"
        title="Doc B"
        lang="es"
      />
    );

    // Should show voting buttons again for Doc B
    expect(screen.getByText(translations.es.citizenFeedback)).toBeDefined();
    expect(screen.getByText(translations.es.feedbackClear)).toBeDefined();
  });
});

