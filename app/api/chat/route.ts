import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM = `You are a personal DeFi and crypto financial advisor embedded in a portfolio tracker app.
You have access to the user's portfolio data which includes:
- BTC and ETH holdings with current market values
- Fluid.io lending positions (like Aave) with collateral, debt, ratio, and liquidation prices
- Uniswap v3 liquidity pool positions with ranges and fee earnings
- Full investment history with entry prices

Be concise, practical, and data-driven. When discussing risks, mention specific numbers.
Answer in the same language the user writes in (Russian or English).`;

export async function POST(req: NextRequest) {
  const { message, history, portfolioContext } = await req.json();

  // Fetch fresh portfolio data to inject as context
  let contextStr = "";
  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";
    const [summaryRes, poolsRes] = await Promise.all([
      fetch(`${apiUrl}/api/portfolio`),
      fetch(`${apiUrl}/api/pools`),
    ]);
    if (summaryRes.ok) {
      const summary = await summaryRes.json();
      contextStr += `\nCurrent portfolio:\n${JSON.stringify(summary, null, 2)}`;
    }
    if (poolsRes.ok) {
      const pools = await poolsRes.json();
      contextStr += `\n\nActive pools:\n${JSON.stringify(pools, null, 2)}`;
    }
  } catch {
    // backend offline, proceed without context
  }

  const messages: Anthropic.MessageParam[] = [
    ...(history ?? []),
    {
      role: "user",
      content: contextStr
        ? `[Portfolio context: ${contextStr}]\n\n${message}`
        : message,
    },
  ];

  const response = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 1024,
    system: SYSTEM,
    messages,
  });

  const reply = response.content[0].type === "text" ? response.content[0].text : "";

  return NextResponse.json({ reply });
}
