import { useState } from "react";

function RiskGauge({ score }) {
  const pct = score / 100;
  const angle = -135 + pct * 270; // -135° to +135°
  const color = score > 70 ? "#ef4444" : score > 40 ? "#f59e0b" : "#10b981";

  return (
    <div className="gauge-wrap">
      <svg viewBox="0 0 120 80" className="gauge-svg">
        {/* Track */}
        <path
          d="M 15 75 A 50 50 0 1 1 105 75"
          fill="none"
          stroke="#1e293b"
          strokeWidth="10"
          strokeLinecap="round"
        />
        {/* Fill */}
        <path
          d="M 15 75 A 50 50 0 1 1 105 75"
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={`${pct * 157} 157`}
          style={{ transition: "stroke-dasharray 0.8s ease" }}
        />
        {/* Needle */}
        <g transform={`rotate(${angle}, 60, 75)`}>
          <line x1="60" y1="75" x2="60" y2="32" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="60" cy="75" r="4" fill={color} />
        </g>
        <text x="60" y="68" textAnchor="middle" fill={color} fontSize="14" fontWeight="bold">
          {score}
        </text>
        <text x="60" y="78" textAnchor="middle" fill="#64748b" fontSize="7">
          / 100
        </text>
      </svg>
      <div className="gauge-label" style={{ color }}>
        {score > 70 ? "HIGH RISK" : score > 40 ? "MEDIUM RISK" : "LOW RISK"}
      </div>
    </div>
  );
}

export default function RiskPanel({ transactions, summary, selectedTx, onSelectTx }) {
  const frauds = transactions.filter((t) => t.prediction === "Fraud");
  const topItems = frauds.length > 0 ? frauds : transactions;
  const sorted = [...topItems].sort((a, b) => b.risk_score - a.risk_score).slice(0, 5);
  const current = selectedTx || sorted[0];

  if (!current) return null;

  return (
    <div className="risk-panel">
      <div className="panel-header">
        <h3 className="panel-title">Risk Analysis</h3>
      </div>

      <div className="risk-top">
        <RiskGauge score={current.risk_score} />
        <div className="risk-meta">
          <div className="risk-amount">₹{Number(current.amount).toLocaleString("en-IN")}</div>
          <div className="risk-cat">{current.category}</div>
          <span className={`badge badge-${current.prediction.toLowerCase()}`}>{current.prediction}</span>
        </div>
      </div>

      <div className="explanation-box">
        <div className="explanation-label">AI Explanation</div>
        <p className="explanation-text">{current.explanation}</p>
      </div>

      {sorted.length > 1 && (
        <div className="risk-list">
          <div className="risk-list-label">Top Flagged Transactions</div>
          {sorted.map((tx, i) => (
            <button
              key={i}
              className={`risk-item ${current === tx ? "selected" : ""}`}
              onClick={() => onSelectTx(tx)}
            >
              <span className="ri-score" style={{ color: tx.risk_score > 70 ? "#ef4444" : "#f59e0b" }}>
                {tx.risk_score}
              </span>
              <span className="ri-amount">₹{Number(tx.amount).toLocaleString("en-IN")}</span>
              <span className="ri-cat">{tx.category}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
