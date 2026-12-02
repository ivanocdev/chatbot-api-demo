// Helpers to read the AI's answer. They are pure functions (no network,
// no database), which keeps them easy to unit test.

/**
 * The model answers in natural language and, when it understood an order,
 * appends one or more JSON blocks like {"items":[...]}. This collects the
 * items from every block and ignores answers where the model is still asking
 * the customer to clarify.
 */
export function parseOrderFromResponse(aiResponse) {
  try {
    const clarificationPhrases = [
      "¿cómo quieres distribuir",
      "¿de qué sabor o sabores",
      "¿cómo lo prefieres",
      "ejemplos:",
      "puedes especificar",
      "¿cuántos de cada",
    ];

    const isAskingForClarification = clarificationPhrases.some((phrase) =>
      aiResponse.toLowerCase().includes(phrase)
    );

    if (isAskingForClarification) {
      console.log("⚠️ IA está pidiendo clarificación - NO procesar JSON aún");
      return { items: [], needsClarification: true };
    }

    // 🔥 NUEVO: Buscar TODOS los bloques JSON en la respuesta
    const jsonMatches = aiResponse.matchAll(/\{"items":\s*\[[\s\S]*?\]\s*\}/g);
    const allItems = [];

    for (const match of jsonMatches) {
      try {
        const jsonStr = match[0];
        console.log("🔍 JSON encontrado:", jsonStr.substring(0, 100) + "...");

        const parsed = JSON.parse(jsonStr);
        if (parsed.items && Array.isArray(parsed.items)) {
          allItems.push(...parsed.items);
          console.log(
            `✅ Parseados ${parsed.items.length} items de este bloque`
          );
        }
      } catch (parseError) {
        console.log("⚠️ Error parseando bloque JSON:", parseError.message);
        continue;
      }
    }

    if (allItems.length === 0) {
      console.log("⚠️ No se encontraron items válidos en la respuesta");
      return { items: [] };
    }

    console.log(`✅ Total items parseados: ${allItems.length}`);
    return { items: allItems };
  } catch (err) {
    console.log("❌ Error general parseando respuesta:", err.message);
    return { items: [] };
  }
}

export function getCleanResponseText(aiResponse) {
  try {
    const jsonStart = aiResponse.indexOf('{"items"');
    if (jsonStart === -1) {
      return aiResponse;
    }
    const cleanText = aiResponse.substring(0, jsonStart).trim();
    return cleanText;
  } catch (error) {
    console.log("⚠️ Error limpiando respuesta:", error.message);
    return aiResponse;
  }
}

export function isEndingOrder(userMessage) {
  const endingPhrases = [
    "sería todo",
    "es todo",
    "ya está",
    "nada más",
    "ya es todo",
    "seria todo",
    "ya no quiero más",
    "no quiero más",
    "termino",
    "listo",
    "ya seria todo",
  ];

  const message = userMessage.toLowerCase().trim();
  return endingPhrases.some((phrase) => message.includes(phrase));
}

export function isSimpleConfirmation(userMessage, previousResponse) {
  const confirmations = ["sí", "si", "ok", "okay", "dale", "perfecto", "claro"];
  const message = userMessage.toLowerCase().trim();

  const isShortConfirmation =
    confirmations.includes(message) && message.length <= 8;
  const previousHadSummary =
    previousResponse &&
    (previousResponse.includes("carrito") ||
      previousResponse.includes("total:") ||
      previousResponse.includes("¿quieres confirmar"));

  return isShortConfirmation && previousHadSummary;
}

