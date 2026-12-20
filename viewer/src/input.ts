type Actions = {
  start: () => void;
  pick: (event: MouseEvent) => { name: string };
  click: (event: MouseEvent) => void;
  turn: (index: number, radians: number) => void;
  reset: () => void;
};

export function bindInput(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  { start, pick, click, turn, reset }: Actions,
) {
  // One tap operates a part. Pinch, pan and cancelled drags never count as taps.
  let press: PointerEvent | undefined;
  let dial: number | undefined;
  let previous = 0;
  const capture = { signal, capture: true };
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      press = e.isPrimary && e.button === 0 ? e : undefined;
      start();
      if (press && e.pointerType === "touch") {
        const name = pick(e).name;
        if (name.startsWith("knob")) {
          dial = Number(name.at(-1));
          previous = e.clientY;
          canvas.setPointerCapture(e.pointerId);
          e.stopImmediatePropagation();
        }
      }
    },
    capture,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (
        press &&
        Math.hypot(press.clientX - e.clientX, press.clientY - e.clientY) >
          (e.pointerType === "touch" ? 9 : 5)
      )
        press = undefined;
      if (dial !== undefined && e.isPrimary) {
        turn(dial, (previous - e.clientY) * 0.045);
        previous = e.clientY;

        e.stopImmediatePropagation();
      } else if (!e.buttons && e.pointerType !== "touch") pick(e);
    },
    capture,
  );
  canvas.addEventListener(
    "pointerup",
    (e) => {
      if (press?.pointerId === e.pointerId) click(e);
      press = undefined;
      if (e.isPrimary) dial = undefined;
    },
    { signal },
  );
  canvas.addEventListener(
    "pointercancel",
    () => {
      press = undefined;
      dial = undefined;
    },
    { signal },
  );
  canvas.addEventListener(
    "wheel",
    (e) => {
      const hover = pick(e).name;
      if (!hover.startsWith("knob")) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      turn(Number(hover.at(-1)), (Math.sign(e.deltaY) * Math.PI) / 12);
    },
    { signal, capture: true, passive: false },
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape") {
        reset();
      }
    },
    { signal },
  );
}
