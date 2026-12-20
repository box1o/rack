import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { mount } from "./viewer";
import "./style.css";

function Rack() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => mount(canvas.current!), []);
  return (
    <canvas
      ref={canvas}
      tabIndex={0}
      aria-label="Interactive rack. Drag to orbit, pinch or scroll to zoom, tap to focus a rack unit and interact. Escape resets the view."
    />
  );
}
createRoot(document.querySelector("main")!).render(<Rack />);
