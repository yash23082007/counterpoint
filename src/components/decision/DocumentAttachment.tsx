import { useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { FileText, X } from "lucide-react";
import { apiFetch } from "../../lib/api";

interface ParsedDocument {
  filename: string;
  mime_type: string;
  size_bytes: number;
  char_count: number;
  word_count: number;
  page_count: number;
  preview: string;
  extracted_text: string;
  warnings: string[];
}

interface DocumentAttachmentProps {
  onExtractedText: (text: string, filename: string) => void;
}

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXT = [".pdf", ".txt", ".md", ".csv", ".json"];

export function DocumentAttachment({ onExtractedText }: DocumentAttachmentProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [doc, setDoc] = useState<ParsedDocument | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    setError("");
    const file = event.target.files?.[0];
    if (!file) return;

    const lower = file.name.toLowerCase();
    if (!ALLOWED_EXT.some((ext) => lower.endsWith(ext))) {
      setError("Upload a PDF, TXT, Markdown, CSV, or JSON document.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    if (file.size > MAX_BYTES) {
      setError("Document must be 5 MB or smaller.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setLoading(true);
    try {
      const response = await apiFetch("/api/documents/parse", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.detail || "Could not parse document.");
      }
      setDoc(payload);
      onExtractedText(payload.extracted_text, payload.filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not parse document.");
      setDoc(null);
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setDoc(null);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="document-attachment">
      <label className="field-label mind-label" htmlFor="decision-document">
        Attach supporting document (optional)
      </label>
      <div className="document-upload-row">
        <input
          ref={inputRef}
          id="decision-document"
          type="file"
          accept=".pdf,.txt,.md,.csv,.json"
          onChange={handleFile}
          disabled={loading}
          className="document-file-input"
        />
        <span className="setup-note">
          {loading
            ? "Parsing document…"
            : "PDF, TXT, MD, CSV, or JSON up to 5 MB. Extracted text is appended to your context."}
        </span>
      </div>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {doc && (
        <div className="document-summary">
          <div className="document-summary-head">
            <span className="document-summary-title">
              <FileText size={14} aria-hidden="true" />
              {doc.filename}
            </span>
            <button
              type="button"
              className="tiny-button"
              onClick={handleClear}
              aria-label="Remove document"
            >
              <X size={13} aria-hidden="true" />
            </button>
          </div>
          <p className="document-summary-meta">
            {doc.word_count} words · {doc.page_count}{" "}
            {doc.page_count === 1 ? "page" : "pages"} ·{" "}
            {Math.max(1, Math.round(doc.size_bytes / 1024))} KB
          </p>
          {doc.warnings.length > 0 && (
            <p className="document-warning">{doc.warnings.join(" ")}</p>
          )}
          <p className="document-preview">{doc.preview}</p>
        </div>
      )}
    </div>
  );
}
