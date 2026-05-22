import HighlightedText from "./HighlightedText";

export default function SideBySideViewer({ sourceText, referenceText, matches }) {
  const sourceMatches = matches.map((m) => ({ chunk: m.source_chunk, color: "#FEF08A" }));
  const refMatches = matches.map((m) => ({ chunk: m.matched_text, color: "#FECACA" }));

  return (
    <div className="grid grid-cols-2 gap-4 h-96">
      <div className="card overflow-y-auto">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Source Document
        </h3>
        <HighlightedText text={sourceText} matches={sourceMatches} />
      </div>
      <div className="card overflow-y-auto">
        <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
          Reference Document
        </h3>
        <HighlightedText text={referenceText} matches={refMatches} />
      </div>
    </div>
  );
}
