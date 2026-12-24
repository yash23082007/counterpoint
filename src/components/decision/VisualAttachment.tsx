import { useState } from "react";
import type { ChangeEvent } from "react";

interface VisualAttachmentProps {
  onFileSelect: (data: { imageData: string; imageMime: string; imageName: string } | null) => void;
}

const MAX_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function VisualAttachment({ onFileSelect }: VisualAttachmentProps) {
  const [preview, setPreview] = useState("");
  const [status, setStatus] = useState(
    "A visual analyst will describe relevant details. The image is sent to Gemini and is not saved."
  );

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      handleRemove();
      return;
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      setStatus("Use a JPG, PNG, or WebP image.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_SIZE) {
      setStatus("Images must be smaller than 5 MB.");
      e.target.value = "";
      return;
    }

    try {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result ?? "");
        const comma = result.indexOf(",");
        if (comma < 0) {
          setStatus("The image could not be read.");
          return;
        }
        const base64 = result.slice(comma + 1);
        setPreview(result);
        setStatus(`${file.name} · ${(file.size / 1024).toFixed(0)} KB`);
        onFileSelect({
          imageData: base64,
          imageMime: file.type,
          imageName: file.name,
        });
      };
      reader.onerror = () => {
        setStatus("The image could not be read.");
      };
      reader.readAsDataURL(file);
    } catch {
      setStatus("The image could not be read.");
    }
  };

  const handleRemove = () => {
    setPreview("");
    setStatus(
      "A visual analyst will describe relevant details. The image is sent to Gemini and is not saved."
    );
    onFileSelect(null);
    const input = document.getElementById("decision-image") as HTMLInputElement;
    if (input) input.value = "";
  };

  return (
    <div className="visual-attach">
      <label htmlFor="decision-image">
        Add visual evidence{" "}
        <span>Optional · JPG, PNG, or WebP · up to 5 MB</span>
      </label>
      <input
        id="decision-image"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
      />
      <div className="visual-preview-row">
        {preview && (
          <img
            id="image-preview"
            src={preview}
            alt="Selected decision evidence"
          />
        )}
        <span id="image-status" role="status">
          {status}
        </span>
        {preview && (
          <button type="button" onClick={handleRemove}>
            Remove
          </button>
        )}
      </div>
    </div>
  );
}
