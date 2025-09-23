type Slot = { start: string; end: string };

// Simple heuristic AI stub: prioritize mornings and sooner dates
export function rerankSlots(slots: Slot[], opts?: { preferMorning?: boolean }): Slot[] {
  const preferMorning = opts?.preferMorning ?? true;
  return slots
    .slice()
    .sort((a, b) => {
      const ad = new Date(a.start).getTime();
      const bd = new Date(b.start).getTime();
      if (ad !== bd) return ad - bd; // sooner first
      if (!preferMorning) return 0;
      const ah = new Date(a.start).getHours();
      const bh = new Date(b.start).getHours();
      const aMorning = ah >= 8 && ah <= 11 ? -1 : 0;
      const bMorning = bh >= 8 && bh <= 11 ? -1 : 0;
      return aMorning - bMorning;
    });
}

export async function rerankSlotsLLM(
  slots: Slot[],
  context: { timeZone: string; durationMin: number; preferMorning?: boolean }
): Promise<Slot[]> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || slots.length === 0) return slots;

  // Cap slots to reduce token usage
  const capped = slots.slice(0, 30);
  const payload = {
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "You are an assistant that ranks interview time slots to maximize show-up and convenience. Prefer sooner dates and morning times unless otherwise indicated.",
      },
      {
        role: "user",
        content:
          `Rank these slots from best to worst. Return strictly JSON of the form {"order":[indices...]}, where indices refer to the array positions. Time zone: ${context.timeZone}. Duration: ${context.durationMin} minutes. Prefer morning: ${context.preferMorning !== false}.\nSlots:\n${capped
            .map((s, i) => `${i}. ${s.start} -> ${s.end}`)
            .join("\n")}`,
      },
    ],
    temperature: 0,
    response_format: { type: "json_object" },
  } as const;

  const ctrl = new AbortController();
  const to = setTimeout(() => ctrl.abort(), 6000);
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    });
    clearTimeout(to);
    if (!res.ok) return slots;
    const data: {
      choices?: Array<{ message?: { content?: string } }>;
    } = await res.json();
    const content = data.choices?.[0]?.message?.content;
    if (!content) return slots;
    const parsed = JSON.parse(content);
    const order: number[] = Array.isArray(parsed?.order) ? parsed.order : [];
    const re = order
      .map((idx) => (Number.isInteger(idx) && idx >= 0 && idx < capped.length ? capped[idx] : null))
      .filter(Boolean) as Slot[];
    // Append any remaining not included
    for (let i = 0; i < capped.length; i++) if (!order.includes(i)) re.push(capped[i]);
    // Add any slots beyond cap at the end
    return re.concat(slots.slice(capped.length));
  } catch {
    clearTimeout(to);
    return slots;
  }
}


