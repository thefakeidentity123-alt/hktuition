/* Lightweight WebGL depth field for the hero. No external library or user data. */
(() => {
  const hero = document.getElementById('home');
  const canvas = document.getElementById('hero-particles');
  if (!hero || !canvas) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const compactScreen = window.matchMedia('(max-width: 767px)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const saveData = Boolean(connection && (connection.saveData || /^(slow-2g|2g)$/.test(connection.effectiveType || '')));
  const animateEnabled = () => !reducedMotion.matches && !saveData;

  let gl;
  try {
    gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
      preserveDrawingBuffer: false
    });
  } catch (error) {
    return;
  }
  if (!gl) return;

  const vertexSource = `
    precision mediump float;
    attribute vec3 aPosition;
    attribute float aPalette;
    attribute float aSize;
    uniform float uDpr;
    uniform float uTime;
    uniform vec2 uPointer;
    uniform float uScroll;
    uniform float uDark;
    uniform float uLinePass;
    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      float yaw = sin(uTime * 0.13) * 0.075 + uPointer.x * 0.12 + uScroll * 0.055;
      float pitch = cos(uTime * 0.10) * 0.045 + uPointer.y * 0.08;
      vec3 p = aPosition;
      float cy = cos(yaw);
      float sy = sin(yaw);
      float cx = cos(pitch);
      float sx = sin(pitch);
      p.xz = mat2(cy, -sy, sy, cy) * p.xz;
      p.yz = mat2(cx, -sx, sx, cx) * p.yz;

      float depth = 2.05 / (2.50 + p.z * 0.58);
      p.xy *= depth;
      p.x += uPointer.x * 0.018 + uScroll * 0.012;
      p.y += uPointer.y * 0.014 - uScroll * 0.015;
      gl_Position = vec4(p.xy, 0.0, 1.0);
      gl_PointSize = clamp(aSize * uDpr * depth, 1.5, 18.0);

      vec3 blue = mix(vec3(0.0745, 0.1608, 0.2941), vec3(0.3765, 0.6471, 0.9804), uDark);
      vec3 green = mix(vec3(0.1137, 0.3059, 0.8471), vec3(0.2039, 0.8275, 0.6000), uDark);
      vec3 gold = mix(vec3(0.8510, 0.4667, 0.0235), vec3(0.9843, 0.7490, 0.1412), uDark);
      if (aPalette < 0.5) {
        vColor = blue;
      } else if (aPalette < 1.5) {
        vColor = green;
      } else {
        vColor = gold;
      }
      vAlpha = mix(0.52, 0.84, clamp(depth, 0.0, 1.0));
    }
  `;

  const fragmentSource = `
    precision mediump float;
    uniform float uLinePass;
    varying vec3 vColor;
    varying float vAlpha;

    void main() {
      if (uLinePass > 0.5) {
        gl_FragColor = vec4(vColor, 0.16 * vAlpha);
        return;
      }
      float radius = length(gl_PointCoord - vec2(0.5)) * 2.0;
      float core = 1.0 - smoothstep(0.05, 0.43, radius);
      float glow = exp(-radius * 4.0) * 0.24;
      float alpha = clamp((core * 0.78 + glow) * vAlpha, 0.0, 0.88);
      gl_FragColor = vec4(vColor, alpha);
    }
  `;

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vertexShader = compileShader(gl.VERTEX_SHADER, vertexSource);
  const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fragmentSource);
  if (!vertexShader || !fragmentShader) return;

  const program = gl.createProgram();
  if (!program) return;
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }

  const attributes = {
    position: gl.getAttribLocation(program, 'aPosition'),
    palette: gl.getAttribLocation(program, 'aPalette'),
    size: gl.getAttribLocation(program, 'aSize')
  };
  const uniforms = {
    dpr: gl.getUniformLocation(program, 'uDpr'),
    time: gl.getUniformLocation(program, 'uTime'),
    pointer: gl.getUniformLocation(program, 'uPointer'),
    scroll: gl.getUniformLocation(program, 'uScroll'),
    dark: gl.getUniformLocation(program, 'uDark'),
    linePass: gl.getUniformLocation(program, 'uLinePass')
  };

  const buffers = { points: null, palettes: null, sizes: null, lines: null, linePalettes: null };
  let pointCount = 0;
  let lineVertexCount = 0;
  let currentCompact = compactScreen.matches;
  let heroVisible = true;
  let animationFrame = 0;
  let pointerX = 0;
  let pointerY = 0;
  let targetPointerX = 0;
  let targetPointerY = 0;
  let scrollOffset = 0;
  let targetScrollOffset = 0;
  let pixelRatio = 1;
  let canvasWidth = 0;
  let canvasHeight = 0;
  let themeIsDark = document.documentElement.dataset.theme === 'dark';

  function makeBuffer(data) {
    const buffer = gl.createBuffer();
    if (!buffer) return null;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return buffer;
  }

  function rebuildCloud(compact) {
    Object.values(buffers).forEach((buffer) => {
      if (buffer) gl.deleteBuffer(buffer);
    });

    const count = compact ? 90 : 220;
    const positions = new Float32Array(count * 3);
    const palettes = new Float32Array(count);
    const sizes = new Float32Array(count);
    let seed = compact ? 202603 : 202612;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (random() * 2 - 1) * 1.12;
      positions[i * 3 + 1] = (random() * 2 - 1) * 0.92;
      positions[i * 3 + 2] = (random() * 2 - 1) * 0.95;
      palettes[i] = Math.floor(random() * 3);
      sizes[i] = 1.4 + random() * 2.3;
    }

    const linePositions = [];
    const linePalettes = [];
    for (let i = 0; i < count; i += 1) {
      const nearest = [];
      for (let j = 0; j < count; j += 1) {
        if (i === j) continue;
        const dx = positions[i * 3] - positions[j * 3];
        const dy = positions[i * 3 + 1] - positions[j * 3 + 1];
        const dz = positions[i * 3 + 2] - positions[j * 3 + 2];
        const distance = dx * dx + dy * dy + dz * dz;
        if (distance > 0.32) continue;
        nearest.push({ index: j, distance });
      }
      nearest.sort((a, b) => a.distance - b.distance);
      nearest.slice(0, 2).forEach(({ index }) => {
        if (index <= i) return;
        linePositions.push(
          positions[i * 3], positions[i * 3 + 1], positions[i * 3 + 2],
          positions[index * 3], positions[index * 3 + 1], positions[index * 3 + 2]
        );
        const palette = (palettes[i] + palettes[index]) / 2;
        linePalettes.push(palette, palette);
      });
    }

    buffers.points = makeBuffer(positions);
    buffers.palettes = makeBuffer(palettes);
    buffers.sizes = makeBuffer(sizes);
    buffers.lines = makeBuffer(new Float32Array(linePositions));
    buffers.linePalettes = makeBuffer(new Float32Array(linePalettes));
    pointCount = count;
    lineVertexCount = linePositions.length / 3;
  }

  function bindAttribute(location, buffer, size) {
    if (location < 0 || !buffer) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
  }

  function resizeCanvas() {
    const bounds = hero.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(bounds.width * pixelRatio);
    const height = Math.round(bounds.height * pixelRatio);
    if (width === canvasWidth && height === canvasHeight) return;
    canvasWidth = width;
    canvasHeight = height;
    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height);
  }

  function drawFrame(timestamp) {
    animationFrame = 0;
    resizeCanvas();
    if (canvasWidth && canvasHeight) {
      pointerX += (targetPointerX - pointerX) * 0.045;
      pointerY += (targetPointerY - pointerY) * 0.045;
      scrollOffset += (targetScrollOffset - scrollOffset) * 0.035;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(program);
      gl.uniform1f(uniforms.dpr, pixelRatio);
      gl.uniform1f(uniforms.time, animateEnabled() ? timestamp * 0.001 : 0);
      gl.uniform2f(uniforms.pointer, pointerX, pointerY);
      gl.uniform1f(uniforms.scroll, scrollOffset);
      gl.uniform1f(uniforms.dark, themeIsDark ? 1 : 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      if (lineVertexCount > 0) {
        gl.uniform1f(uniforms.linePass, 1);
        bindAttribute(attributes.position, buffers.lines, 3);
        bindAttribute(attributes.palette, buffers.linePalettes, 1);
        if (attributes.size >= 0) {
          gl.disableVertexAttribArray(attributes.size);
          gl.vertexAttrib1f(attributes.size, 1);
        }
        gl.drawArrays(gl.LINES, 0, lineVertexCount);
      }

      gl.uniform1f(uniforms.linePass, 0);
      bindAttribute(attributes.position, buffers.points, 3);
      bindAttribute(attributes.palette, buffers.palettes, 1);
      bindAttribute(attributes.size, buffers.sizes, 1);
      gl.drawArrays(gl.POINTS, 0, pointCount);
      gl.disable(gl.BLEND);
    }

    if (animateEnabled() && heroVisible && !document.hidden) {
      animationFrame = window.requestAnimationFrame(drawFrame);
    }
  }

  function requestDraw() {
    if (!animationFrame) animationFrame = window.requestAnimationFrame(drawFrame);
  }

  rebuildCloud(currentCompact);
  resizeCanvas();
  requestDraw();

  if (typeof ResizeObserver === 'function') {
    const resizeObserver = new ResizeObserver(() => {
      const nextCompact = compactScreen.matches;
      if (nextCompact !== currentCompact) {
        currentCompact = nextCompact;
        rebuildCloud(currentCompact);
      }
      resizeCanvas();
      requestDraw();
    });
    resizeObserver.observe(hero);
  } else {
    window.addEventListener('resize', () => {
      const nextCompact = compactScreen.matches;
      if (nextCompact !== currentCompact) {
        currentCompact = nextCompact;
        rebuildCloud(currentCompact);
      }
      resizeCanvas();
      requestDraw();
    }, { passive: true });
  }

  if (typeof IntersectionObserver === 'function') {
    const visibilityObserver = new IntersectionObserver((entries) => {
      heroVisible = entries.some((entry) => entry.isIntersecting);
      requestDraw();
    }, { threshold: 0.01 });
    visibilityObserver.observe(hero);
  }

  if (finePointer.matches) {
    hero.addEventListener('pointermove', (event) => {
      const bounds = hero.getBoundingClientRect();
      targetPointerX = Math.max(-1, Math.min(1, ((event.clientX - bounds.left) / bounds.width - 0.5) * 2));
      targetPointerY = Math.max(-1, Math.min(1, ((event.clientY - bounds.top) / bounds.height - 0.5) * -2));
    }, { passive: true });
    hero.addEventListener('pointerleave', () => {
      targetPointerX = 0;
      targetPointerY = 0;
    }, { passive: true });
  }

  window.addEventListener('scroll', () => {
    if (reducedMotion.matches || !compactScreen.matches) return;
    const bounds = hero.getBoundingClientRect();
    const progress = (window.innerHeight * 0.48 - bounds.top) / Math.max(bounds.height, 1);
    targetScrollOffset = Math.max(-0.8, Math.min(0.8, progress));
  }, { passive: true });

  document.addEventListener('visibilitychange', requestDraw);
  reducedMotion.addEventListener?.('change', requestDraw);
  compactScreen.addEventListener?.('change', () => {
    currentCompact = compactScreen.matches;
    rebuildCloud(currentCompact);
    resizeCanvas();
    requestDraw();
  });

  const themeObserver = new MutationObserver(() => {
    themeIsDark = document.documentElement.dataset.theme === 'dark';
    requestDraw();
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    if (animationFrame) window.cancelAnimationFrame(animationFrame);
    animationFrame = 0;
  });
})();
