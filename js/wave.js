/* SafeSourcing hero wave.
   A procedural point mesh drawn with WebGL. The surface and projection are
   defined once here (surface(), project()) and mirrored in the vertex shader,
   so the HTML callouts can be anchored to exact points on the wave.
   Design space: x 0..1 across, y 0..1 down, aspect DESIGN_ASPECT. */
(function (root) {
  'use strict';

  var DESIGN_ASPECT = 1672 / 853;
  var LOOP_SECONDS = 16;
  var TAU = Math.PI * 2;

  function smoothstep(a, b, x) {
    var t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  // Depth of the green price line for a given x on the surface.
  function pathZ(x) {
    return 0.70 - 0.50 * smoothstep(-0.80, 0.05, x) + 0.12 * smoothstep(0.05, 1.2, x);
  }

  // Height of the surface. x: -2.2..1.3 (left to right), z: -0.6 near .. 1 far.
  function surface(x, z, phase) {
    var crest = 0.74 * Math.exp(-Math.pow((x + 0.56) / 0.30, 2)) * (0.25 + 0.75 * smoothstep(-0.3, 0.75, z));
    var shoulder = 0.26 * Math.exp(-Math.pow((x + 1.05) / 0.34, 2)) * (0.3 + 0.7 * z);
    var wall = 3.0 * Math.pow(smoothstep(0.16, 1.30, x), 1.6) * (0.55 + 0.75 * z);
    var dip = -0.07 * Math.exp(-Math.pow(x / 0.20, 2));
    var calm = 1 - 0.94 * Math.exp(-Math.pow((z - pathZ(x)) / 0.17, 2));
    var ripple = (0.040 * Math.sin(5.0 * x + 6.0 * z + phase)
                + 0.026 * Math.sin(9.0 * x - 5.0 * z + 2.0 * phase + 1.3)
                + 0.018 * Math.sin(3.0 * x + 11.0 * z - phase + 0.6)) * calm;
    return crest + shoulder + wall + dip + ripple;
  }

  // Surface point to design space.
  function project(x, z, h) {
    var p = 1.32 - 0.74 * z;
    return {
      x: 0.73 + x * 0.25 * p - z * 0.15,
      y: 0.817 - z * 0.36 - h * 0.305 * p,
      p: p
    };
  }

  function anchor(x) {
    var z = pathZ(x);
    var q = project(x, z, surface(x, z, 0));
    return { x: q.x, y: q.y };
  }

  // The three callout anchors, in design space.
  var ANCHORS = {
    prior: anchor(-0.60),
    field: anchor(-0.30),
    low: anchor(0.0)
  };

  // Which part of design space a box of the given aspect shows:
  // cover, anchored to the right and bottom edges.
  function viewFor(boxAspect) {
    if (boxAspect >= DESIGN_ASPECT) {
      var vh = DESIGN_ASPECT / boxAspect;
      return { x: 0, y: 1 - vh, w: 1, h: vh };
    }
    var vw = boxAspect / DESIGN_ASPECT;
    return { x: 1 - vw, y: 0, w: vw, h: 1 };
  }

  var VERT = [
    'attribute vec3 a_p;',            // mesh: x, z, kind   globe: lon, lat, kind
    'uniform float u_phase;',
    'uniform float u_spin;',
    'uniform vec4 u_view;',
    'uniform float u_px;',            // device pixels per design width
    'varying vec4 v_col;',
    'float sstep(float a, float b, float x){ float t = clamp((x-a)/(b-a),0.,1.); return t*t*(3.-2.*t); }',
    'float pathZ(float x){ return 0.70 - 0.50*sstep(-0.80,0.05,x) + 0.12*sstep(0.05,1.2,x); }',
    'float surf(float x, float z){',
    '  float crest = 0.74*exp(-pow((x+0.56)/0.30,2.))*(0.25+0.75*sstep(-0.3,0.75,z));',
    '  float shoulder = 0.26*exp(-pow((x+1.05)/0.34,2.))*(0.3+0.7*z);',
    '  float wall = 3.0*pow(sstep(0.16,1.30,x),1.6)*(0.55+0.75*z);',
    '  float dip = -0.07*exp(-pow(x/0.20,2.));',
    '  float calm = 1.-0.94*exp(-pow((z-pathZ(x))/0.17,2.));',
    '  float ripple = (0.040*sin(5.0*x+6.0*z+u_phase)+0.026*sin(9.0*x-5.0*z+2.0*u_phase+1.3)+0.018*sin(3.0*x+11.0*z-u_phase+0.6))*calm;',
    '  return crest+shoulder+wall+dip+ripple;',
    '}',
    'void main(){',
    '  float kind = a_p.z;',
    '  vec2 d; float size; vec4 col;',
    '  if (kind > 2.5) {',               // globe
    '    float lon = a_p.x + u_spin; float lat = a_p.y;',
    '    vec3 s = vec3(cos(lat)*sin(lon), sin(lat), cos(lat)*cos(lon));',
    '    float tilt = 0.38; s = vec3(s.x, s.y*cos(tilt)-s.z*sin(tilt), s.y*sin(tilt)+s.z*cos(tilt));',
    '    d = vec2(0.845 + s.x*0.150, 0.300 - s.y*0.150*' + DESIGN_ASPECT.toFixed(5) + ');',
    '    size = 0.0016; float front = sstep(-0.25, 0.6, s.z);',
    '    col = vec4(0.58, 0.85, 1.0, 0.05 + 0.07*front);',
    '  } else {',
    '    float x = a_p.x; float z = a_p.y;',
    '    if (kind > 1.5) z = pathZ(x);',
    '    float h = surf(x, z);',
    '    float p = 1.32 - 0.74*z;',
    '    d = vec2(0.73 + x*0.25*p - z*0.15, 0.817 - z*0.36 - h*0.305*p);',
    '    float near = pow(clamp((1.-z)/1.6, 0., 1.), 2.4);',
    '    vec3 blue = vec3(0.10, 0.36, 1.0); vec3 cyan = vec3(0.20, 0.86, 1.0); vec3 green = vec3(0.447, 1.0, 0.0);',
    '    float lift = clamp(h*1.3, 0., 1.);',
    '    vec3 c = mix(blue, cyan, 0.25 + 0.75*lift);',
    '    float trough = exp(-pow(x/0.30,2.)) * (0.35 + 0.65*near);',
    '    c = mix(c, green, clamp(trough*0.9, 0., 1.));',
    '    float valley = sstep(0.07,0.20,z-pathZ(x)) * sstep(-0.52,-0.30,x) * (1.-sstep(0.50,0.95,x));',
    '    float edge = sstep(0.34,0.47,d.x) * (1.-sstep(1.22,1.30,x)) * (1.-0.94*valley) * (1.-sstep(0.80,1.0,z)*(1.-sstep(0.2,0.7,x)));',
    '    if (kind < 0.5) {',             // mesh point
    '      size = 0.0010 + 0.0080*near;',
    '      col = vec4(c, (0.34 + 0.50*near + 0.22*lift) * edge);',
    '    } else if (kind < 1.5) {',      // ridge line
    '      size = 0.0017 + 0.0010*near;',
    '      col = vec4(mix(c, vec3(0.75,0.95,1.0), 0.45), 0.85*edge);',
    '    } else {',                      // green price line
    '      float g = 1.-sstep(0.10, 0.75, x);',
    '      size = 0.0024;',
    '      col = vec4(mix(cyan, mix(green, vec3(0.85,1.0,0.6), 0.25), g), 0.95*sstep(-0.95,-0.70,x)*(1.-sstep(0.95,1.25,x)));',
    '    }',
    '  }',
    '  gl_Position = vec4(((d.x-u_view.x)/u_view.z)*2.-1., 1.-((d.y-u_view.y)/u_view.w)*2., 0., 1.);',
    '  gl_PointSize = max(1.2, size*u_px);',
    '  v_col = col;',
    '}'
  ].join('\n');

  var FRAG = [
    'precision mediump float;',
    'varying vec4 v_col;',
    'void main(){',
    '  float r = length(gl_PointCoord - 0.5);',
    '  float a = smoothstep(0.5, 0.28, r);',
    '  if (a < 0.01) discard;',
    '  gl_FragColor = vec4(v_col.rgb * v_col.a * a, v_col.a * a);',
    '}'
  ].join('\n');

  function buildPoints() {
    var pts = [];
    var i, j;
    var COLS = 330, ROWS = 110;
    for (j = 0; j < ROWS; j++) {
      var z = -0.6 + 1.6 * Math.pow(j / (ROWS - 1), 0.62);
      var step = z < -0.3 ? 4 : z < 0.0 ? 3 : z < 0.22 ? 2 : 1;
      for (i = 0; i < COLS; i += step) {
        var x = -2.2 + 3.5 * (i + (j % 2) * 0.5 * step) / (COLS - 1);
        pts.push(x, z, 0);
      }
    }
    var ridges = [-0.34, -0.12, 0.08, 0.26, 0.42, 0.57, 0.71, 0.85];
    for (j = 0; j < ridges.length; j++) {
      for (i = 0; i < 2600; i++) pts.push(-2.2 + 3.5 * i / 2599, ridges[j], 1);
    }
    for (i = 0; i < 2600; i++) pts.push(-0.95 + 2.2 * i / 2599, 0, 2);
    var meshCount = pts.length / 3;
    for (j = -8; j <= 8; j++) {
      var lat = j * Math.PI / 18;
      var n = Math.max(6, Math.round(64 * Math.cos(lat)));
      for (i = 0; i < n; i++) pts.push(TAU * i / n, lat, 3);
    }
    return { data: new Float32Array(pts), meshCount: meshCount, total: pts.length / 3 };
  }

  function compile(gl, type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  }

  /* create(canvas) returns { draw(seconds), resize(), ok } or null when WebGL
     is unavailable. The caller owns the animation loop. */
  function create(canvas) {
    var gl;
    try {
      gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true }) ||
           canvas.getContext('experimental-webgl');
    } catch (e) { gl = null; }
    if (!gl) return null;

    var prog, buf, pts, loc = {};
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
    } catch (e) { return null; }

    pts = buildPoints();
    buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, pts.data, gl.STATIC_DRAW);
    gl.useProgram(prog);
    loc.p = gl.getAttribLocation(prog, 'a_p');
    loc.phase = gl.getUniformLocation(prog, 'u_phase');
    loc.spin = gl.getUniformLocation(prog, 'u_spin');
    loc.view = gl.getUniformLocation(prog, 'u_view');
    loc.px = gl.getUniformLocation(prog, 'u_px');
    gl.enableVertexAttribArray(loc.p);
    gl.vertexAttribPointer(loc.p, 3, gl.FLOAT, false, 0, 0);
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    var view = { x: 0, y: 0, w: 1, h: 1 };
    var pxPerDesign = 1672;
    var lost = false;
    canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost = true; });

    function resize() {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return view;
      var dpr = Math.min(root.devicePixelRatio || 1, 2);
      var w = Math.round(rect.width * dpr), h = Math.round(rect.height * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      view = viewFor(rect.width / rect.height);
      pxPerDesign = w / view.w;
      return view;
    }

    function draw(seconds) {
      if (lost) return false;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(loc.phase, TAU * (seconds % LOOP_SECONDS) / LOOP_SECONDS);
      gl.uniform1f(loc.spin, TAU * (seconds % 120) / 120);
      gl.uniform4f(loc.view, view.x, view.y, view.w, view.h);
      gl.uniform1f(loc.px, pxPerDesign);
      gl.drawArrays(gl.POINTS, 0, pts.total);
      return true;
    }

    return { draw: draw, resize: resize, isLost: function () { return lost; } };
  }

  var api = {
    DESIGN_ASPECT: DESIGN_ASPECT,
    LOOP_SECONDS: LOOP_SECONDS,
    ANCHORS: ANCHORS,
    surface: surface,
    project: project,
    viewFor: viewFor,
    create: create
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SSWave = api;
})(typeof window !== 'undefined' ? window : globalThis);
