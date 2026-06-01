export default function Dashboard({ summary, transactions = [] }) {
  const cards = [
    {
      label: "Total Transactions",
      value: summary.total.toLocaleString(),
      icon: "◈",
      cls: "card-total",
    },
    {
      label: "Fraud Detected",
      value: `${summary.fraud.toLocaleString()}`,
      sub: `${summary.fraud_pct}% of total`,
      icon: "⚠",
      cls: "card-fraud",
    },
    {
      label: "Safe Transactions",
      value: `${summary.safe.toLocaleString()}`,
      sub: `${summary.safe_pct}% of total`,
      icon: "✓",
      cls: "card-safe",
    },
    {
      label: "Avg Risk Score",
      value: `${summary.avg_risk}/100`,
      icon: "◎",
      cls: "card-risk",
    },
  ];

  // Group by category to find fraud distribution
  const categoryStats = {};
  transactions.forEach((t) => {
    if (!categoryStats[t.category]) {
      categoryStats[t.category] = { total: 0, fraud: 0 };
    }
    categoryStats[t.category].total += 1;
    if (t.prediction === "Fraud") {
      categoryStats[t.category].fraud += 1;
    }
  });

  const sortedCategories = Object.entries(categoryStats)
    .map(([name, stats]) => ({
      name,
      total: stats.total,
      fraud: stats.fraud,
    }))
    .sort((a, b) => b.fraud - a.fraud || b.total - a.total)
    .slice(0, 4);

  const hasAnomalies = sortedCategories.some((c) => c.fraud > 0);

  return (
    <div className="dashboard-container">
      <div className="dashboard">
        {cards.map((c) => (
          <div key={c.label} className={`stat-card ${c.cls}`}>
            <span className="stat-icon">{c.icon}</span>
            <div className="stat-body">
              <div className="stat-value">{c.value}</div>
              {c.sub && <div className="stat-sub">{c.sub}</div>}
              <div className="stat-label">{c.label}</div>
            </div>
          </div>
        ))}
      </div>

      {hasAnomalies && (
        <div className="category-distribution">
          <div className="dist-header">
            <h3 className="dist-title">Anomalies by Category</h3>
            <span className="dist-subtitle">Top active categories flagged by AI model</span>
          </div>
          <div className="dist-bars">
            {sortedCategories.map((cat) => {
              const maxFraud = Math.max(...sortedCategories.map((c) => c.fraud), 1);
              const barWidth = (cat.fraud / maxFraud) * 100;
              return (
                <div key={cat.name} className="dist-row">
                  <span className="dist-name">{cat.name}</span>
                  <div className="dist-progress-wrap">
                    <div className="dist-progress-fill" style={{ width: `${barWidth}%` }} />
                  </div>
                  <span className="dist-count">
                    {cat.fraud} {cat.fraud === 1 ? "anomaly" : "anomalies"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
