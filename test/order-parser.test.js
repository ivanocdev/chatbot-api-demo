import { describe, it, expect } from "vitest";
import {
  parseOrderFromResponse,
  getCleanResponseText,
  isEndingOrder,
  isSimpleConfirmation,
} from "../src/utils/order-parser.js";

const answer =
  'Listo, agregué a tu pedido 2 paquetes de mango y 1 de guayaba.\n' +
  '{"items":[{"product_id":1,"sabor":"Mango","cantidad":2}]}\n' +
  '{"items":[{"product_id":1,"sabor":"Guayaba","cantidad":1}]}';

describe("parseOrderFromResponse", () => {
  it("collects items from every JSON block in the answer", () => {
    const { items } = parseOrderFromResponse(answer);
    expect(items).toHaveLength(2);
    expect(items[1]).toMatchObject({ sabor: "Guayaba", cantidad: 1 });
  });

  it("does not process anything while the model is asking for clarification", () => {
    const res = parseOrderFromResponse('¿De qué sabor o sabores los quieres? {"items":[{"cantidad":1}]}');
    expect(res).toEqual({ items: [], needsClarification: true });
  });

  it("skips malformed blocks instead of failing", () => {
    const { items } = parseOrderFromResponse('{"items":[{"cantidad":}]} {"items":[{"cantidad":3}]}');
    expect(items).toEqual([{ cantidad: 3 }]);
  });
});

describe("getCleanResponseText", () => {
  it("removes the JSON so the customer only sees the message", () => {
    expect(getCleanResponseText(answer)).toBe("Listo, agregué a tu pedido 2 paquetes de mango y 1 de guayaba.");
  });

  it("returns plain answers untouched", () => {
    expect(getCleanResponseText("¡Hola! ¿Qué te gustaría pedir?")).toBe("¡Hola! ¿Qué te gustaría pedir?");
  });
});

describe("conversation intents", () => {
  it("detects when the customer is done ordering", () => {
    expect(isEndingOrder("Sería todo, gracias")).toBe(true);
    expect(isEndingOrder("y también 2 de uva")).toBe(false);
  });

  it("treats a short 'sí' as confirmation only after a cart summary", () => {
    expect(isSimpleConfirmation("sí", "Total: $1,008.00 ¿quieres confirmar?")).toBe(true);
    expect(isSimpleConfirmation("sí", "¿Qué sabor prefieres?")).toBe(false);
    expect(isSimpleConfirmation("sí, pero agrega uno de mango", "total: $10")).toBe(false);
  });
});
