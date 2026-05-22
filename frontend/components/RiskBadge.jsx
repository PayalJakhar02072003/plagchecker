export default function RiskBadge({ score, riskLevel }) {
  const level = riskLevel || (score < 0.2 ? "low" : score <= 0.5 ? "medium" : "high");

  const config =
    {
      low: {
        label: "Low Risk",
        className: "bg-green-100 text-green-700 border-green-200",
        dot: "bg-green-500",
      },
      medium: {
        label: "Medium Risk",
        className: "bg-amber-100 text-amber-700 border-amber-200",
        dot: "bg-amber-500",
      },
      high: {
        label: "High Risk",
        className: "bg-red-100 text-red-700 border-red-200",
        dot: "bg-red-500",
      },
    }[level] || {
      label: "Unknown",
      className: "bg-gray-100 text-gray-700 border-gray-200",
      dot: "bg-gray-500",
    };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border ${config.className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
}
