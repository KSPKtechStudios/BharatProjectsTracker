// Keep the cursor fixed over the same map point for a wheel gesture. Preview
// the scale on the compositor, then let Leaflet project the final view once.
export function installZoom(map) {
  const node = map.getContainer();
  const pane = map.getPane("mapPane");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let anchor,
    target,
    shown,
    frame,
    last,
    timer,
    moving = false;
  map
    .on("movestart", () => {
      moving = true;
    })
    .on("moveend", () => {
      moving = false;
    });
  function cancel() {
    if (!anchor) return;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    pane.style.scale = "";
    pane.style.transformOrigin = "";
    frame = null;
    anchor = null;
  }
  function commit() {
    if (!anchor) return;
    const point = anchor;
    const snap = map.options.zoomSnap;
    const z = Math.round(target / snap) * snap;
    cancel();
    if (Math.abs(map.getZoom() - z) > 0.001)
      map.setZoomAround(point, z, { animate: false });
  }
  function draw(now) {
    frame = null;
    const ratio = reduced.matches
      ? 1
      : 1 - Math.exp(-Math.max(1, now - last) / 35);
    last = now;
    shown += (target - shown) * ratio;
    // Rebase a long gesture without skipping any of the wheel deltas.
    if (shown - map.getZoom() < -0.37 || shown - map.getZoom() > 1.15) {
      const point = anchor,
        end = target;
      target = shown;
      commit();
      if (Math.abs(end - map.getZoom()) > 0.025)
        zoom(end - map.getZoom(), point);
      return;
    }
    pane.style.scale = String(map.getZoomScale(shown));
    if (Math.abs(target - shown) > 0.002) frame = requestAnimationFrame(draw);
  }
  function zoom(delta, point = map.getSize().divideBy(2)) {
    if (anchor && point.distanceTo(anchor) > 55) commit();
    if (!anchor) {
      if (moving) map.stop();
      anchor = point;
      last = performance.now();
      shown = target = map.getZoom();
      pane.style.transformOrigin = point.x + "px " + point.y + "px";
    }
    target = Math.min(
      map.getMaxZoom(),
      Math.max(map.getMinZoom(), target + delta),
    );
    if (frame == null) frame = requestAnimationFrame(draw);
    clearTimeout(timer);
    timer = setTimeout(commit, 105);
  }
  function wheel(e) {
    e.preventDefault();
    if (!e.deltaY || e.buttons) return;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 110 : 1;
    const delta = -e.deltaY * unit * (e.ctrlKey ? 0.017 : 0.0035);
    zoom(
      Math.max(-0.5, Math.min(0.5, delta)),
      map.mouseEventToContainerPoint(e),
    );
  }
  node.addEventListener("wheel", wheel, { passive: false });
  node.addEventListener("pointerdown", commit, true);
  map.on("movestart resize", cancel);
  map.on("unload", () => {
    cancel();
    node.removeEventListener("wheel", wheel);
    node.removeEventListener("pointerdown", commit, true);
  });
  return zoom;
}

// View history is local to this map and never changes the browser's history.
export function viewHistory(map, update) {
  const readView = () => ({ center: map.getCenter(), zoom: map.getZoom() });
  const stack = [readView()];
  let current = 0,
    restoring = false;
  function notify() {
    update({ back: current > 0, forward: current < stack.length - 1 });
  }
  map.on("moveend", () => {
    if (restoring || !map.getSize().x) return;
    const prev = stack[current],
      view = readView();
    if (
      view.zoom === prev.zoom &&
      map.project(prev.center).distanceTo(map.project(view.center)) < 2
    )
      return;
    stack.splice(current + 1, Infinity, view);
    if (stack.length > 50) stack.shift();
    current = stack.length - 1;
    notify();
  });
  return (step) => {
    const view = stack[current + step];
    if (!view) return;
    restoring = true;
    try {
      map.setView(view.center, view.zoom, { animate: false });
      current += step;
      notify();
    } finally {
      restoring = false;
    }
  };
}
