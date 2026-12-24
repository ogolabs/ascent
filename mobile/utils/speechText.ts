/**
 * Converts AI replies into smooth, natural spoken text for TTS
 * by removing markdown, parenthetical hex addresses, and symbols
 * that sound robotic when read aloud.
 */
export function formatTextForSpeech(raw: string): string {
  if (!raw) return "";

  return raw
    // Strip markdown headings, bold/italic markers, inline code ticks
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/(^|\s)_([^_]+)_(?=\s|[.,!?]|$)/g, "$1$2")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*/g, "")
    // Remove parenthetical full or truncated 0x hex addresses like "(0x71c7...976f)"
    .replace(/\s*\(\s*0x[a-fA-F0-9]{4,}(?:\.{2,}|…)?[a-fA-F0-9]*\s*\)/g, "")
    // Replace standalone full or truncated 0x hex addresses
    .replace(/\b0x[a-fA-F0-9]{4,}(?:\.{2,}|…)?[a-fA-F0-9]*\b/g, "that wallet address")
    // Speak "@handle" naturally as "handle" instead of "at sign handle"
    .replace(/@([a-zA-Z0-9_]+)/g, "$1")
    // Replace common symbols with natural spoken words
    .replace(/\s*→\s*/g, " to ")
    .replace(/\$0\.00\b/g, "zero dollars")
    // Collapse excess whitespace
    .replace(/\s+/g, " ")
    .trim();
}
