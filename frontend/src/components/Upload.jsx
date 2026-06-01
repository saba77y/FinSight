import { useRef, useState } from "react";

export default function Upload({ onUpload, loading, error, role = "User" }) {
  const inputRef = useRef();
  const [dragging, setDragging] = useState(false);

  const handleFile = (file) => {
    if (file && file.name.endsWith(".csv")) onUpload(file);
  };

  const onDrop = (e) => {
    e.preventDefault();
    if (role !== "Admin") return;
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const isReadOnly = role !== "Admin";

  return (
    <div className="upload-page">
      <div className="upload-hero">
        <h1 className="hero-title">
          Detect Fraud.<br />Understand Risk.
        </h1>
        <p className="hero-sub">
          {isReadOnly 
            ? "Inspect transaction reports and AI-powered risk explanations live."
            : "Upload your transactions CSV and get instant AI-powered fraud analysis."}
        </p>
      </div>

      <div
        className={`drop-zone ${dragging ? "dragging" : ""} ${loading ? "loading" : ""} ${isReadOnly ? "readonly-zone" : ""}`}
        onDragOver={(e) => { 
          e.preventDefault(); 
          if (!isReadOnly) setDragging(true); 
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => !loading && !isReadOnly && inputRef.current.click()}
        style={{ cursor: isReadOnly ? "default" : "pointer" }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv"
          style={{ display: "none" }}
          onChange={(e) => handleFile(e.target.files[0])}
          disabled={isReadOnly}
        />
        {loading ? (
          <div className="upload-loading">
            <div className="spinner" />
            <p>Analysing transactions…</p>
          </div>
        ) : isReadOnly ? (
          <div className="restricted-overlay">
            <div className="drop-icon">🔒</div>
            <p className="drop-label">Read-Only Session</p>
            <p className="drop-sub" style={{ maxWidth: "340px", margin: "0.2rem auto 0" }}>
              Only Administrators can upload new CSV records. Please wait for transaction datasets to be initialized.
            </p>
          </div>
        ) : (
          <>
            <div className="drop-icon">📂</div>
            <p className="drop-label">Drop your CSV here</p>
            <p className="drop-sub">or click to browse</p>
            <button className="upload-btn">Upload Transactions</button>
          </>
        )}
      </div>

      {error && <div className="error-box">⚠ {error}</div>}

      {!isReadOnly && (
        <div className="sample-hint">
          <strong>CSV must include:</strong> <code>amount</code> column.
          Optional: <code>category</code> column.
        </div>
      )}
    </div>
  );
}
