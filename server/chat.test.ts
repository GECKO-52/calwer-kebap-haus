import { describe, expect, it } from "vitest";

function formatOrderSummary(items: { name: string; quantity: number; price: number }[], total: number): string {
  const lines = items.map(i => `${i.quantity}x ${i.name} – ${(i.price / 100).toFixed(2).replace('.', ',')}€`);
  lines.push(`Gesamt: ${(total / 100).toFixed(2).replace('.', ',')}€`);
  return lines.join('\n');
}

function formatGreeting(name: string): string {
  return `Hallo ${name}! Wie kann ich dir helfen?`;
}

describe("chat message formatting", () => {
  it("should format order summary correctly", () => {
    const items = [
      { name: "Döner Kebap", quantity: 2, price: 700 },
      { name: "Cola 0,33l", quantity: 1, price: 250 },
    ];
    const summary = formatOrderSummary(items, 1650);
    expect(summary).toContain("2x Döner Kebap");
    expect(summary).toContain("1x Cola 0,33l");
    expect(summary).toContain("Gesamt: 16,50€");
  });

  it("should format greeting message", () => {
    const msg = formatGreeting("Kemal");
    expect(msg).toContain("Kemal");
    expect(msg.length).toBeGreaterThan(0);
  });

  it("should format price in euro correctly", () => {
    expect((700 / 100).toFixed(2).replace('.', ',')).toBe("7,00");
    expect((1150 / 100).toFixed(2).replace('.', ',')).toBe("11,50");
    expect((950 / 100).toFixed(2).replace('.', ',')).toBe("9,50");
  });

  it("should handle empty order", () => {
    const summary = formatOrderSummary([], 0);
    expect(summary).toContain("Gesamt: 0,00€");
  });
});
