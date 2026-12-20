import { escapeHtml } from "./renderText";

export type ObservatoryPath = {
  option: string;
  evidence: string;
  inference: string;
  faultLine: string;
};

export function observatoryMarkup(paths: ObservatoryPath[]) {
  if (!paths || paths.length === 0) return "";
  return `
    <section class="observatory-map" aria-label="Decision Observatory Map">
      <div class="observatory-heading">
        <div>
          <span class="eyebrow"><span class="pulse"></span> VISUAL DECISION MAP</span>
          <h3>Decision Observatory</h3>
        </div>
        <span class="criteria-hint">Paths · Evidence · Inferences · Fault Lines</span>
      </div>
      <div class="observatory-grid">
        ${paths
          .map(
            (p) => `
          <div class="observatory-path" tabindex="0" role="region" aria-label="Path: ${escapeHtml(p.option)}">
            <h4>${escapeHtml(p.option)}</h4>
            <div class="observatory-evidence provenance-evidence">
              <span class="source-provenance">EVIDENCE BASE</span>
              <p>${escapeHtml(p.evidence)}</p>
            </div>
            <div class="observatory-evidence provenance-inference">
              <span class="source-provenance">INFERRED LOGIC</span>
              <p>${escapeHtml(p.inference)}</p>
            </div>
            <div class="fault-line">
              <strong>Fault line:</strong> ${escapeHtml(p.faultLine)}
            </div>
          </div>
        `,
          )
          .join("")}
      </div>
    </section>
  `;
}
