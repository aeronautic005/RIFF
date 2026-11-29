import { generateGeminiContent } from "@/lib/ai/gemini"
import { WORSHIP_SYSTEM_INSTRUCTION } from "@/lib/ai/prompts"

export interface ChatMessage {
  id: string
  role: "user" | "assistant" | "system"
  content: string
  createdAt: string
  model?: string
  isMock?: boolean
}

const CHAT_STORAGE_KEY = "worshipflow_ai_chat_v2"

export const INITIAL_ASSISTANT_MESSAGE: ChatMessage = {
  id: "msg-welcome",
  role: "assistant",
  content: `### Welcome to Worship Director AI
I'm connected to your church song library, team roster, and Sunday setlists. Ask me about:
- **Setlist Planning**: Balanced 5-song Sunday arcs (2 Joyful + 3 Worship)
- **Vocal Keys & Harmonies**: Sweet spots for France, Maegan, Andrei, Roxh, Argel, and Deanne
- **Band Cues**: Transitions and dynamics for Drums (Aeron/Kyle), Keys (Dave/Rym), Bass (Lowell), and Guitars (Morley/Ned)
- **9:00 AM Rehearsal**: Focused run-through checklists before the 2:30 PM service

> Pick any prompt below or type your own question to get started.`,
  createdAt: new Date().toISOString(),
  model: "gemini-2.5-flash",
}

export function getChatHistory(): ChatMessage[] {
  if (typeof window === "undefined") return [INITIAL_ASSISTANT_MESSAGE]
  try {
    const raw = localStorage.getItem(CHAT_STORAGE_KEY)
    if (!raw) return [INITIAL_ASSISTANT_MESSAGE]
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [INITIAL_ASSISTANT_MESSAGE]
  } catch {
    return [INITIAL_ASSISTANT_MESSAGE]
  }
}

export function saveChatHistory(messages: ChatMessage[]): void {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages))
  } catch (err) {
    console.error("Failed to save chat history:", err)
  }
}

export function clearChatHistory(): void {
  if (typeof window === "undefined") return
  try {
    localStorage.removeItem(CHAT_STORAGE_KEY)
  } catch (err) {
    console.error("Failed to clear chat history:", err)
  }
}

/**
 * Rich, topic-aware local director replies when GEMINI_API_KEY is not configured yet.
 * Evaluates ONLY the latest userPrompt so every question receives a distinct, tailored answer.
 */
function buildContextualLocalReply(userPrompt: string): string {
  const q = userPrompt.toLowerCase()

  // 1. Rehearsal / 9:00 AM / Checklist / Prep (checked first so rehearsal prompts mentioning keys/transitions land here)
  if (q.includes("rehearsal") || q.includes("9:00") || q.includes("9am") || q.includes("checklist") || q.includes("prep")) {
    return `### Sunday 9:00 AM Rehearsal Plan
Keep rehearsal tight so the team finishes fresh before the 2:30 PM service:

1. **9:00 – 9:15 AM · Soundcheck & Line Check**: Verify click/tempo with Aeron/Kyle (Drums), Lowell (Bass), and Keys 1 & 2 pad levels.
2. **9:15 – 9:45 AM · Song Arrangements & Bridges**: Run the tricky transitions first (especially Bridge drop-outs and Chorus \`x2\` repeats).
3. **9:45 – 10:10 AM · Vocal Harmonies**: Lock 3rd-above harmonies with your 3 weekly backup vocalists on Chorus 2 and Bridge peaks.
4. **10:10 – 10:25 AM · Full Flow Run**: Practice the exact Joyful → Worship transition without stopping.

> **Focus Reminder:** Double-check any songs marked **Needs Work** on the Team Readiness dashboard before running the full set.`
  }

  // 2. Setlist / 5-song / lineup planning
  if (q.includes("setlist") || q.includes("5-song") || q.includes("arc") || q.includes("lineup")) {
    return `### Recommended 5-Song Sunday Worship Arc
Here is a balanced flow built from your active Song Library:

1. **Thank God I'm Free** · \`Key G\` · \`128 BPM\` — High-energy opener to engage the congregation immediately.
2. **Awit ng Pagsamba** · \`Key E\` · \`120 BPM\` — Tagalog joyful praise; keep the upbeat groove rolling from Song 1.
3. **Jesus Be The Center** · \`Key D\` · \`68 BPM\` — Smooth step-down into reflective worship; keys pad leads the transition.
4. **Holy Forever** · \`Key G\` · \`72 BPM\` — Anthem worship peak; build dynamics cleanly into the Chorus repeat.
5. **Shout To The Lord** · \`Key A\` · \`76 BPM\` — Familiar congregation closer with strong vocal harmonies.

> **Director Tip:** Have Dave (Keys 1) hold a warm \`D\` pad after Song 2 so the drop from \`120 BPM\` to \`68 BPM\` feels seamless.`
  }

  // 3. Dedicated Sunday Musical Keys Question ("What keys should we use for this Sunday?")
  if (
    q.includes("what key") ||
    q.includes("which key") ||
    q.includes("keys should") ||
    q.includes("use for this sunday") ||
    q.includes("best key")
  ) {
    return `### Recommended Keys for This Sunday
Here are the best congregation-friendly keys matched to your current Sunday lineup:

1. **Thank God I'm Free** → \`Key G\` — Bright, energetic praise range; easy open chords for Ned (Acoustic) and clean pocket for vocals.
2. **Jesus Be The Center** → \`Key D\` — Smooth relative step from \`Key G\` (no awkward jump); sits warmly in the middle register for lead and backup harmonies.
3. **Shout To The Lord** → \`Key A\` — Classic worship key with strong lift on the Chorus (or \`Key G\` if you want to stay in one unified key center).

> **Key Flow Tip:** Keeping songs in adjacent keys (\`G\` → \`D\` → \`A\`) lets Dave & Rym glide between songs with a single sustained pad.`
  }

  // 4. Transitions / Keys / Pads
  if (q.includes("transition") || q.includes("pad") || q.includes("dave") || q.includes("rym")) {
    return `### Smooth Keys & Pad Transition Plan
To bridge from a fast Joyful song (\`Key G\`) into slow Worship (\`Key D\`) without dead air:

1. **Hold the Final Chord**: End the Joyful song cleanly on a resonant \`G\` chord while Drums decay with a light cymbal swell.
2. **Warm Pad Crossfade**: Rym (Keys 2) fades in a \`D\` ambient shimmer pad while Dave (Keys 1) plays a gentle \`Gmaj7 → A/G → D/F#\` turnaround.
3. **Set the New Tempo**: Ned (Acoustic Guitar) enters lightly on downbeats at \`68–72 BPM\` before the vocals begin Verse 1.

> **Band Cue:** No hard snare hit on the transition—let the vocal leader breathe for 2 bars before singing.`
  }

  // 4. Vocal Sweet Spots / Harmonies / Singers
  if (
    q.includes("vocal") ||
    q.includes("sweet spot") ||
    q.includes("harmon") ||
    q.includes("france") ||
    q.includes("maegan") ||
    q.includes("andrei") ||
    q.includes("roxh") ||
    q.includes("argel") ||
    q.includes("deanne")
  ) {
    return `### Vocal Sweet Spots & Harmony Guide
Recommended keys and harmony cues for your vocal rotation:

- **France & Maegan (Lead Vocals)**: Strongest warmth and projection in \`Key G\`, \`Key A\`, and \`Key E\`—leaves headroom for bridge crescendos without vocal strain.
- **Andrei & Argel**: Comfortable mid-range pocket in \`Key D\` and \`Key E\`; ideal for anchoring unison verses and resonant tenor/baritone harmony.
- **Roxh & Deanne (Backup Vocals)**: Blend softly on Verse 2, then open up on **3rd-above harmonies** during Chorus 2 and Bridge repeats.

> **Stage Tip:** Keep backup mics slightly behind the lead vocal on Verse 1 so the congregation locks onto the melody first.`
  }

  // 5. Drums / Bass / Dynamics / Groove
  if (q.includes("drum") || q.includes("bass") || q.includes("aeron") || q.includes("kyle") || q.includes("lowell") || q.includes("dynamic")) {
    return `### Drums & Bass Dynamic Cues
Locking the rhythm section for **Aeron / Kyle (Drums)** and **Lowell (Bass)**:

- **Intro & Verse 1**: Keep kick and bass tight on root notes (\`1\` and \`3\`); avoid busy fills so vocals sit cleanly on top.
- **Pre-Chorus Build**: Gradual floor-tom and snare crescendo with Lowell driving steady eighth notes into the Chorus.
- **Bridge Drop-Out**: Drop drums to light ride/cymbal swells (or full drop for voices only), then bring the full band back on the final Chorus.

> **Pocket Check:** Agree on the exact tempo (\`BPM\`) before count-in so Joyful songs don't rush on Chorus 2.`
  }

  // 6. Guitar / Capo / Morley / Ned
  if (q.includes("guitar") || q.includes("capo") || q.includes("morley") || q.includes("ned")) {
    return `### Guitar 1 (Lead) & Guitar 2 (Acoustic) Cues
Creating clean space between **Morley (Lead)** and **Ned (Acoustic)**:

- **Ned (Acoustic)**: Use Capo shapes (\`Capo 2\` in D shapes for \`Key E\`, or open \`G\` shapes) to provide warm rhythmic strumming in the midrange.
- **Morley (Electric Lead)**: Stay in the upper register with dotted-eighth delay riffs on Intros and Choruses so you never clash with Acoustic or Keys 1.
- **Worship Swells**: Use volume-pedal swells with ambient reverb during Verse 1 and prayer moments.

> **Tip:** Open any song's **Chords** sheet and toggle **Guitar Capo** to get instant capo fret suggestions.`
  }

  // 7. Smart general worship director response for any custom question
  return `### Worship Director Suggestion
Here's how I'd approach **"${userPrompt.slice(0, 90)}"** for your Sunday team:

- **Keep the Flow Intentional**: Start with clear tempo and key agreement before rehearsal so every musician (Drums, Keys, Bass, Guitars, Vocals) shares the same roadmap.
- **Highlight One Focus Point**: Pick the single most important transition or dynamic shift and rehearse it twice at 9:00 AM until it feels automatic.
- **Confirm Readiness Early**: Have each member update their status on **Practice Hub** by Saturday night so Sunday morning stays calm and focused.

> Want something more specific? Try asking for a **5-song setlist**, **key transition plan**, **vocal harmonies**, or **drums & bass cues**!`
}

export async function sendChatMessage(
  history: ChatMessage[],
  userPrompt: string,
  contextSystemInstruction?: string
): Promise<ChatMessage> {
  const systemInstruction = contextSystemInstruction || WORSHIP_SYSTEM_INSTRUCTION

  // Format past turns for context
  const recentHistory = history
    .slice(-8)
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => `${m.role === "user" ? "User" : "Worship Director"}: ${m.content}`)
    .join("\n\n")

  const fullPrompt = `${recentHistory ? `Conversation History:\n${recentHistory}\n\n` : ""}User: ${userPrompt}\n\nWorship Director:`

  const response = await generateGeminiContent(fullPrompt, {
    model: "gemini-2.5-flash",
    systemInstruction,
    temperature: 0.4,
    responseMimeType: "text/plain",
  })

  const finalContent = response.isMock
    ? buildContextualLocalReply(userPrompt)
    : response.text

  return {
    id: `msg-${Date.now()}`,
    role: "assistant",
    content: finalContent,
    createdAt: new Date().toISOString(),
    model: response.model,
    isMock: response.isMock,
  }
}
