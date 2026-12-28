const switcher = document.querySelector('.switch');
switcher.hidden = false;
for (const button of switcher.querySelectorAll('button')) {
  button.addEventListener('click', () => {
    for (const choice of switcher.querySelectorAll('button')) {
      choice.setAttribute('aria-pressed', choice === button);
    }
    document.querySelector('.paper').classList.toggle('compact', button.dataset.view === 'compact');
  });
}

// Orthographic view of circular sections along a trefoil curve.
(() => {
  const canvas = document.querySelector('#knot');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const tau = 2 * Math.PI;
  const { sin, cos, atan2, hypot } = Math;
  const figure = canvas.closest('figure');
  figure.hidden = false;
  const home = { yaw: -.42, pitch: .12 };
  let { yaw, pitch } = home;
  const spin = -.86;
  let frame = 0;
  let drag;
  const count = 322;
  const rings = Array.from({ length: count }, (_, i) => {
    const t = tau * i / count;
    const t2 = 2 * t, t3 = 3 * t;
    return {
      center: [sin(t) + 2 * sin(t2), cos(t) - 2 * cos(t2), -1.15 * sin(t3)],
      tangent: [cos(t) + 4 * cos(t2), -sin(t) + 4 * sin(t2), -3.45 * cos(t3)],
      radius: .68 + .11 * cos(t3)
    };
  });

  function project([x, y, z]) {
    const a = x * cos(yaw) - z * sin(yaw);
    const b = z * cos(yaw) + x * sin(yaw);
    const c = y * cos(pitch) + b * sin(pitch);
    return [a * cos(spin) - c * sin(spin), a * sin(spin) + c * cos(spin), b * cos(pitch) - y * sin(pitch)];
  }

  function render() {
    frame = 0;
    const width = canvas.width, height = canvas.height;
    const parts = rings.map(({ center, tangent, radius }) => {
      const [x, y, z] = project(center);
      const [a, b, c] = project(tangent);
      const scale = Math.abs(c) / hypot(a, b, c);
      const angle = atan2(b, a);
      // The tangent gives the visible half of the ring and its projected step.
      const side = c >= 0 ? 1 : -1;
      const step = hypot(a, b) * tau / count;
      return { x, y, z, angle, radius, scale, side, step };
    }).sort((a, b) => a.z - b.z);
    const left = Math.min(...parts.map(p => p.x));
    const right = Math.max(...parts.map(p => p.x));
    const top = Math.min(...parts.map(p => p.y));
    const bottom = Math.max(...parts.map(p => p.y));
    const k = Math.min(width / 7.9, height / 7.7);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.translate((width - k * (left + right)) / 2, (height - k * (top + bottom)) / 2);
    ctx.scale(k, k);
    for (const { x, y, z, radius, scale, angle, side, step } of parts) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      const start = side * Math.PI / 2;
      const end = start + Math.PI;
      const minor = radius * scale;
      // Fill through to the next section to occlude the opposite strand,
      // including at turns where a ring projects to just a line.
      ctx.beginPath();
      ctx.ellipse(0, 0, minor, radius, 0, 0, tau);
      ctx.fillStyle = '#102320';
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0, minor, radius, 0, start, end);
      ctx.ellipse(side * step * 1.35, 0, minor, radius, 0, end, start, true);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.ellipse(x, y, minor, radius, angle, start, end);
      const edge = ctx.createLinearGradient(x - .54, y - .54, x + .54, y + .54);
      edge.addColorStop(0, '#fff6dc');
      edge.addColorStop(.27, '#e0c69e');
      edge.addColorStop(.5, '#917e62');
      edge.addColorStop(.75, '#f3d8af');
      edge.addColorStop(1, '#887151');
      ctx.globalAlpha = Math.min(1, .82 + z * .135);
      ctx.lineWidth = .027;
      ctx.strokeStyle = edge;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function update() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function resize() {
    const dpr = Math.min(3, Math.max(devicePixelRatio, 2));
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    render();
  }

  new ResizeObserver(resize).observe(canvas);
  const turnButton = figure.querySelector('button');
  const hint = figure.querySelector('figcaption span');
  let turned = false;
  function setTurned(next) {
    if (turned === next) return;
    turned = next;
    hint.textContent = turned ? 'Reset view' : 'Drag to rotate';
    turnButton.title = turned ? 'Reset the knot' : 'Turn the knot';
    turnButton.setAttribute('aria-label', turnButton.title);
  }
  function reset() {
    ({ yaw, pitch } = home);
    setTurned(false);
    update();
  }
  turnButton.addEventListener('click', () => {
    if (turned) return reset();
    yaw += .84;
    setTurned(true);
    update();
  });
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, yaw, pitch };
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
    setTurned(true);
    yaw = drag.yaw + 4 * (e.clientX - drag.x) / canvas.clientWidth;
    pitch = drag.pitch + 4 * (e.clientY - drag.y) / canvas.clientHeight;
    update();
  });
  canvas.addEventListener('lostpointercapture', () => { drag = undefined; });
  canvas.addEventListener('keydown', e => {
    switch (e.key) {
      case 'ArrowRight': yaw += .12; break;
      case 'ArrowLeft': yaw -= .12; break;
      case 'ArrowUp': pitch -= .12; break;
      case 'ArrowDown': pitch += .12; break;
      case 'Home': e.preventDefault(); reset(); return;
      default: return;
    }
    e.preventDefault();
    setTurned(true);
    update();
  });
})();
