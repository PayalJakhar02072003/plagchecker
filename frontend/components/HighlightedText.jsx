export default function HighlightedText({ text, matches }) {
  if (!matches || matches.length === 0) {
    return <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{text}</p>;
  }

  const parts = [];
  const sortedMatches = [...matches].sort((a, b) => {
    const posA = text.indexOf(a.chunk);
    const posB = text.indexOf(b.chunk);
    return posA - posB;
  });

  let lastIndex = 0;

  for (const match of sortedMatches) {
    const absoluteIdx = text.indexOf(match.chunk, lastIndex);
    if (absoluteIdx === -1) continue;

    if (absoluteIdx > lastIndex) {
      parts.push({ text: text.slice(lastIndex, absoluteIdx), highlighted: false, color: "" });
    }

    parts.push({ text: match.chunk, highlighted: true, color: match.color });
    lastIndex = absoluteIdx + match.chunk.length;
  }

  if (lastIndex < text.length) {
    parts.push({ text: text.slice(lastIndex), highlighted: false, color: "" });
  }

  return (
    <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
      {parts.map((part, i) =>
        part.highlighted ? (
          <mark
            key={i}
            style={{ backgroundColor: part.color, padding: "0 2px", borderRadius: "2px" }}
          >
            {part.text}
          </mark>
        ) : (
          <span key={i}>{part.text}</span>
        )
      )}
    </p>
  );
}
