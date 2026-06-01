import { useState } from "react";

export default function TransactionTable({ transactions, selectedTx, onSelectTx }) {
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const PAGE_SIZE = 10;

  const filtered = transactions.filter((t) => {
    const matchesFilter = filter === "All" ? true : t.prediction === filter;
    const matchesSearch =
      t.category.toLowerCase().includes(search.toLowerCase()) ||
      t.amount.toString().includes(search);
    return matchesFilter && matchesSearch;
  });

  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  const handleDownloadCSV = () => {
    const frauds = transactions.filter((t) => t.prediction === "Fraud");
    if (frauds.length === 0) {
      alert("No anomalous transactions found to export.");
      return;
    }
    const csvRows = [
      "Amount,Category,Prediction,Risk Score,AI Explanation",
      ...frauds.map(
        (t) =>
          `${t.amount},"${t.category}",${t.prediction},${t.risk_score},"${t.explanation.replace(/"/g, '""')}"`
      ),
    ];
    const csvContent = "data:text/csv;charset=utf-8," + csvRows.join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "finsight_fraud_anomalies.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="table-panel">
      <div className="panel-header">
        <h3 className="panel-title">Transactions</h3>
        <div className="filter-tabs">
          {["All", "Fraud", "Safe"].map((f) => (
            <button
              key={f}
              className={`filter-tab ${filter === f ? "active" : ""} tab-${f.toLowerCase()}`}
              onClick={() => {
                setFilter(f);
                setSearch("");
                setPage(0);
              }}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="table-search-bar">
        <input
          type="text"
          placeholder="Search by category or amount..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
          className="search-input"
        />
        <button className="export-btn" onClick={handleDownloadCSV}>
          📥 Export Fraud Report
        </button>
      </div>

      <div className="table-wrap">
        <table className="tx-table">
          <thead>
            <tr>
              <th>Amount</th>
              <th>Category</th>
              <th>Prediction</th>
              <th>Risk</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((tx, i) => (
              <tr
                key={i}
                className={`${tx.prediction === "Fraud" ? "row-fraud" : ""} ${
                  selectedTx === tx ? "row-selected" : ""
                }`}
                onClick={() => onSelectTx(tx)}
                style={{ cursor: "pointer" }}
              >
                <td className="col-amount">₹{Number(tx.amount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</td>
                <td>{tx.category}</td>
                <td>
                  <span className={`badge badge-${tx.prediction.toLowerCase()}`}>
                    {tx.prediction}
                  </span>
                </td>
                <td>
                  <div className="risk-bar-wrap">
                    <div
                      className="risk-bar-fill"
                      style={{
                        width: `${tx.risk_score}%`,
                        background: tx.risk_score > 70 ? "#ef4444" : tx.risk_score > 40 ? "#f59e0b" : "#10b981",
                      }}
                    />
                    <span className="risk-bar-num">{tx.risk_score}</span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="pagination">
          <button disabled={page === 0} onClick={() => setPage((p) => p - 1)}>‹</button>
          <span>{page + 1} / {totalPages}</span>
          <button disabled={page === totalPages - 1} onClick={() => setPage((p) => p + 1)}>›</button>
        </div>
      )}
    </div>
  );
}
