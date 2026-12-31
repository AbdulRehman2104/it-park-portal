// Puts a given picture of a building (cut out, transparent background) into the 3D scene of a tour, in place of the tour's own model.
// The picture is laid over two upright walls that stand as they do in the picture: the front and the right side. So the building
// really turns a little when the camera moves, stands on the damp ground, is mirrored in it and has the same sky as the other parks.
//
// How the picture was taken (all in pixels of the picture), worked out from its lines:
//   corner: the upright edge between front and side.  horizon, middle, lens: height of the eye, middle and focal length.  turn: how far from the right (degrees)
const PICTURES = {
  'it-park-03': {
    file: 'it-park-03.webp', size: [1402, 1122], corner: 1003, horizon: 1028, middle: 701, lens: 2290, turn: 31.5,
    at: [6, 4.7], away: 22.66, foot: 40,                    // where the corner stands in the scene, how far from the eye, and how far below the horizon the building ends
    left: -9.6, right: -11, box: [-6.9, 6, -6.6, 10.4],     // walls: how far to the left and to the back; ends of the building (left, right, back, top)
    eye: 1.55,
  },
};
export const pictureOf = slug => PICTURES[slug];

const swap = (js, from, to) => { if (!js.includes(from)) throw new Error(`building.js changed; adapt tools/picture.mjs: "${from.slice(0, 70)}"`); return js.replace(from, () => to); };

/* the tour's building.js, with the picture instead of the model */
export function withPicture(js, slug) {
  const p = PICTURES[slug], a = p.turn * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), u = (p.corner - p.middle) / p.lens;
  const eye = [p.at[0] + p.away * (s - u * c), p.foot / p.lens * p.away, p.at[1] + p.away * (c + u * s)];      // the eye that saw the picture
  const [x0, x1, z1, top] = p.box, zf = p.at[1];
  const edges = [[x0, 0, zf], [x0, top, zf], [x1, 0, zf], [x1, top, zf], [x1, 0, z1], [x1, top, z1]];
  js = swap(js, 'dist = 16.5, f = 1', `dist = ${Math.hypot(eye[0], eye[2]).toFixed(2)}, f = 1`);
  js = swap(js, 'if (f >= 1.25) break;', 'break;');
  js = swap(js, 'EYE = 2.6, EDGES = [];', `EYE = ${p.eye}, EDGES = [];`);
  js = swap(js, 'function fit() {', `EDGES = ${JSON.stringify(edges)};\n    function fit() {`);
  // nothing in front of the picture: no annex, no visitors, no plants, no cars, no lamp post on the right
  js = swap(js, 'm.K = 11; m.box(XR, 0, -2.0, 7.35, 2.28, 4.30, PLASTER, .18, 0);', 'if (0) { m.K = 11; m.box(XR, 0, -2.0, 7.35, 2.28, 4.30, PLASTER, .18, 0); }');
  js = swap(js, 'm.box(XR, 2.28, -2.05, 7.41, 2.40, 4.36, PLASTER, 1.1, 0); m.K = 0; m.box(6.28, .10, 4.30, 6.96, 1.60, 4.33, DARKWOOD, 0, 0); m.box(6.24, 1.60, 4.30, 7.0, 1.64, 4.34, STEEL);', '');
  js = swap(js, '[[-10.0, 9.8, 1], [10.4, 9.6, -1]].forEach(function (q) { m.K = 0; m.cyl(q[0], q[1], 0, 6.2', '[[-10.0, 9.8, 1]].forEach(function (q) { m.K = 0; m.cyl(q[0], q[1], 0, 6.2');
  js = swap(js, 'car(m, -8.6, 7.6, 2.72, [.45, .47, .50]); yield; car(m, 8.8, 7.9, 2.35, [.012, .013, .017]); yield; car(m, -14.6, 12.6, 1.57, [.42, .45, .49]); yield; car(m, 15.0, 13.4, -1.57, [.30, .045, .035]); yield;', '');
  js = swap(js, 'person(m, 4.45, 5.55, POD, .9); person(m, -1.8, 7.1, 0, .9); person(m, 2.2, 7.7, 0, .9); person(m, 2.7, 7.5, 0, .86); person(m, -4.9, 6.9, 0, .9); person(m, 6.6, 8.2, 0, .88);', '');
  js = swap(js, '[[yard, 0], [greens(), 2]]', '[[yard, 0]]');
  js = swap(js, 'var all = parts.concat(lids, around).filter(function (q) { return !(day', 'var all = around.filter(function (q) { return !q.night && !(day');
  js = swap(js, 'gl.uniform1f(u.bloom, day ? .22 : 1);', 'gl.uniform1f(u.bloom, .16);');            // the lamps in the picture already have their glow
  js = swap(js, 'var glass = parts.concat(lids);', 'var glass = [];');
  js = swap(js, 'function drawTex(mir, sign) {', 'function drawTex(mir, sign) { if (sign) drawPicture(mir); return;');
  return swap(js, 'function pass(prog, dst, set) {', `var pic = null;
    function drawPicture(mir) {
      if (!pic) {
        var sh = function (t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
        pic = { p: gl.createProgram(), a: gl.createVertexArray(), t: gl.createTexture() };
        gl.attachShader(pic.p, sh(gl.VERTEX_SHADER, '#version 300 es\\nprecision highp float;layout(location=0) in vec3 p;uniform mat4 VP;uniform float mir;out vec3 P;void main(){P=p;gl_Position=VP*vec4(p.x,p.y*mir,p.z,1.);}'));
        // The colours are given to the scene so that they come out of its last step (glow, film curve) as they are in the picture
        gl.attachShader(pic.p, sh(gl.FRAGMENT_SHADER, '#version 300 es\\nprecision highp float;in vec3 P;uniform sampler2D tex;uniform float mir;out vec4 o;' +
          'const vec3 E=vec3(${eye.map(v => v.toFixed(5)).join()}),R=vec3(${c.toFixed(6)},0.,${(-s).toFixed(6)}),F=vec3(${(-s).toFixed(6)},0.,${(-c).toFixed(6)});' +
          'void main(){vec3 d=P-E;float z=dot(d,F);vec2 u=vec2(${p.middle.toFixed(1)}+${p.lens.toFixed(1)}*dot(d,R)/z,${p.horizon.toFixed(1)}-${p.lens.toFixed(1)}*d.y/z)/vec2(${p.size.map(v => v.toFixed(1)).join()});' +
          'if(u.x<0.||u.y<0.||u.x>1.||u.y>1.||(mir<0.&&P.y<0.))discard;vec4 c=texture(tex,u);if(c.a<.004)discard;' +
          'vec3 t=min(pow(c.rgb/c.a,vec3(2.2)),vec3(.93)),b=.59*t-.03,x=(b+sqrt(b*b+.56*t*(2.51-2.43*t)))/(2.*(2.51-2.43*t))/1.25;' +
          'if(mir<0.)x=min(x,vec3(1.6))*vec3(1.,.95,.88)*exp(-P.y*.16);o=vec4(x*c.a,c.a);}'));
        gl.linkProgram(pic.p); if (!gl.getProgramParameter(pic.p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pic.p));
        var q = function (ax, az, bx, bz) { return [ax, -.6, az, bx, -.6, bz, bx, 15, bz, ax, -.6, az, bx, 15, bz, ax, 15, az]; }, b = gl.createBuffer();
        gl.bindVertexArray(pic.a); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(q(${p.right}<0?${p.at[0]}:0, ${p.right}, ${p.at[0]}, ${p.at[1]}).concat(q(${p.left}, ${p.at[1]}, ${p.at[0]}, ${p.at[1]}))), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pic.t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, window.PICTURE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      }
      var u = function (n) { return gl.getUniformLocation(pic.p, n); };
      gl.useProgram(pic.p); gl.uniformMatrix4fv(u('VP'), false, cam.VP); gl.uniform1f(u('mir'), mir); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pic.t); gl.uniform1i(u('tex'), 0);
      if (mir > 0) gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(pic.a); gl.drawArrays(gl.TRIANGLES, 0, 12); gl.enable(gl.DEPTH_TEST);
    }
    function pass(prog, dst, set) {`);
}
