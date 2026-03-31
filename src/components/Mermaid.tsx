import React, { useEffect, useRef } from "react";
import mermaid from "mermaid";

mermaid.initialize({
  startOnLoad: true,
  theme: "default",
  securityLevel: "loose",
  fontFamily: "Inter, sans-serif",
});

interface MermaidProps {
  chart: string;
}

const Mermaid: React.FC<MermaidProps> = ({ chart }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ref.current && chart) {
      mermaid.contentLoaded();
      mermaid.render(`mermaid-${Math.random().toString(36).substr(2, 9)}`, chart).then(({ svg }) => {
        if (ref.current) {
          ref.current.innerHTML = svg;
        }
      }).catch(err => {
        console.error("Mermaid Render Error:", err);
        if (ref.current) {
          ref.current.innerHTML = `<div class="p-4 bg-red-50 text-red-600 border border-red-200 rounded text-sm font-mono">Invalid Mermaid code: ${err.message}</div>`;
        }
      });
    }
  }, [chart]);

  return <div ref={ref} className="mermaid-container flex justify-center p-4 bg-white rounded-lg shadow-sm overflow-auto max-w-full" />;
};

export default Mermaid;
