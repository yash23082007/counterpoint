import { useState } from "react";
import type { MouseEvent } from "react";

/**
 * Lightweight 1px isometric SVG accent that subtly responds to pointer motion.
 * Inspired by Hairline's minimal geometric aesthetic without visual clutter.
 */
export function HairlineIsoAccent() {
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    setOffset({ x: nx * 10, y: ny * 8 });
  };

  const handleLeave = () => setOffset({ x: 0, y: 0 });

  return (
    <div
      className="hairline-iso-wrap"
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 220 140"
        fill="none"
        className="hairline-iso-svg"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Base isometric grid */}
        <g stroke="currentColor" strokeOpacity="0.16" strokeWidth="1">
          <path d="M110 18 L196 66 L110 114 L24 66 Z" />
          <path d="M67 42 L153 90" />
          <path d="M153 42 L67 90" />
          <path d="M110 18 L110 114" />
        </g>

        {/* Left / right opposing prism planes (advocate pair) */}
        <g
          stroke="currentColor"
          strokeOpacity="0.45"
          strokeWidth="1"
          transform={`translate(${(-offset.x * 0.6).toFixed(2)}, ${(-offset.y * 0.5).toFixed(2)})`}
        >
          <path d="M52 54 L88 34 L88 68 L52 88 Z" />
          <path d="M52 54 L36 45 L72 25 L88 34" />
        </g>

        <g
          stroke="currentColor"
          strokeOpacity="0.45"
          strokeWidth="1"
          transform={`translate(${(offset.x * 0.6).toFixed(2)}, ${(offset.y * 0.5).toFixed(2)})`}
        >
          <path d="M168 54 L132 34 L132 68 L168 88 Z" />
          <path d="M168 54 L184 45 L148 25 L132 34" />
        </g>

        {/* Center judge convergence node */}
        <g
          transform={`translate(${(offset.x * 0.25).toFixed(2)}, ${(offset.y * 0.3).toFixed(2)})`}
        >
          <path
            d="M110 42 L134 55 L110 68 L86 55 Z"
            stroke="currentColor"
            strokeOpacity="0.85"
            strokeWidth="1"
          />
          <path
            d="M86 55 L86 81 L110 94 L134 81 L134 55"
            stroke="currentColor"
            strokeOpacity="0.65"
            strokeWidth="1"
          />
          <path
            d="M110 68 L110 94"
            stroke="currentColor"
            strokeOpacity="0.65"
            strokeWidth="1"
          />
          <circle cx="110" cy="55" r="2.2" fill="currentColor" fillOpacity="0.85" />
        </g>
      </svg>
    </div>
  );
}
