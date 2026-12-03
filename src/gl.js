(function () {
  "use strict";

  const M4 = {
    identity() {
      return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    },

    perspective(fov, aspect, near, far) {
      const f = 1 / Math.tan(fov / 2);
      const range = 1 / (near - far);
      const out = new Float32Array(16);
      out[0] = f / aspect;
      out[5] = f;
      out[10] = (near + far) * range;
      out[11] = -1;
      out[14] = near * far * 2 * range;
      return out;
    },

    lookAt(eye, target, up) {
      let zx = eye[0] - target[0];
      let zy = eye[1] - target[1];
      let zz = eye[2] - target[2];
      let length = Math.hypot(zx, zy, zz) || 1;
      zx /= length;
      zy /= length;
      zz /= length;

      let xx = up[1] * zz - up[2] * zy;
      let xy = up[2] * zx - up[0] * zz;
      let xz = up[0] * zy - up[1] * zx;
      length = Math.hypot(xx, xy, xz) || 1;
      xx /= length;
      xy /= length;
      xz /= length;

      const yx = zy * xz - zz * xy;
      const yy = zz * xx - zx * xz;
      const yz = zx * xy - zy * xx;

      return new Float32Array([
        xx,
        yx,
        zx,
        0,
        xy,
        yy,
        zy,
        0,
        xz,
        yz,
        zz,
        0,
        -(xx * eye[0] + xy * eye[1] + xz * eye[2]),
        -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
        -(zx * eye[0] + zy * eye[1] + zz * eye[2]),
        1,
      ]);
    },

    multiply(a, b) {
      const out = new Float32Array(16);
      for (let column = 0; column < 4; column += 1) {
        const c0 = column * 4;
        for (let row = 0; row < 4; row += 1) {
          out[c0 + row] =
            a[row] * b[c0] +
            a[4 + row] * b[c0 + 1] +
            a[8 + row] * b[c0 + 2] +
            a[12 + row] * b[c0 + 3];
        }
      }
      return out;
    },

    translation(x, y, z) {
      return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
    },

    rotationX(angle) {
      const s = Math.sin(angle);
      const c = Math.cos(angle);
      return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
    },

    rotationY(angle) {
      const s = Math.sin(angle);
      const c = Math.cos(angle);
      return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
    },

    rotationZ(angle) {
      const s = Math.sin(angle);
      const c = Math.cos(angle);
      return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    },

    scale(x, y, z) {
      return new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
    },

    model(x, y, z, rotationY, scaleX, scaleY, scaleZ, rotationX, rotationZ) {
      let matrix = this.translation(x, y, z);
      if (rotationY) matrix = this.multiply(matrix, this.rotationY(rotationY));
      if (rotationX) matrix = this.multiply(matrix, this.rotationX(rotationX));
      if (rotationZ) matrix = this.multiply(matrix, this.rotationZ(rotationZ));
      if (scaleX !== 1 || scaleY !== 1 || scaleZ !== 1) {
        matrix = this.multiply(matrix, this.scale(scaleX, scaleY, scaleZ));
      }
      return matrix;
    },

    part(parent, x, y, z, scaleX, scaleY, scaleZ, rotationX, rotationZ) {
      const local = this.model(x, y, z, 0, scaleX, scaleY, scaleZ, rotationX || 0, rotationZ || 0);
      return this.multiply(parent, local);
    },
  };

  function createMesh(positions, normals, colors) {
    return { positions, normals, colors, count: positions.length / 3 };
  }

  function createBoxMesh() {
    const positions = [];
    const normals = [];
    const colors = [];

    function addFace(normal, corners) {
      const order = [0, 1, 2, 0, 2, 3];
      for (const index of order) {
        const corner = corners[index];
        positions.push(corner[0], corner[1], corner[2]);
        normals.push(normal[0], normal[1], normal[2]);
        colors.push(1, 1, 1);
      }
    }

    addFace([1, 0, 0], [
      [0.5, -0.5, -0.5],
      [0.5, 0.5, -0.5],
      [0.5, 0.5, 0.5],
      [0.5, -0.5, 0.5],
    ]);
    addFace([-1, 0, 0], [
      [-0.5, -0.5, 0.5],
      [-0.5, 0.5, 0.5],
      [-0.5, 0.5, -0.5],
      [-0.5, -0.5, -0.5],
    ]);
    addFace([0, 1, 0], [
      [-0.5, 0.5, -0.5],
      [-0.5, 0.5, 0.5],
      [0.5, 0.5, 0.5],
      [0.5, 0.5, -0.5],
    ]);
    addFace([0, -1, 0], [
      [-0.5, -0.5, 0.5],
      [-0.5, -0.5, -0.5],
      [0.5, -0.5, -0.5],
      [0.5, -0.5, 0.5],
    ]);
    addFace([0, 0, 1], [
      [-0.5, -0.5, 0.5],
      [-0.5, 0.5, 0.5],
      [0.5, 0.5, 0.5],
      [0.5, -0.5, 0.5],
    ]);
    addFace([0, 0, -1], [
      [0.5, -0.5, -0.5],
      [0.5, 0.5, -0.5],
      [-0.5, 0.5, -0.5],
      [-0.5, -0.5, -0.5],
    ]);

    return createMesh(
      new Float32Array(positions),
      new Float32Array(normals),
      new Float32Array(colors),
    );
  }

  function createSphereMesh(segments, rings, colorAt) {
    const positions = [];
    const normals = [];
    const colors = [];

    function addVertex(x, y, z, color) {
      positions.push(x, y, z);
      normals.push(x, y, z);
      colors.push(color[0], color[1], color[2]);
    }

    for (let ring = 0; ring < rings; ring += 1) {
      const phi0 = (ring / rings) * Math.PI;
      const phi1 = ((ring + 1) / rings) * Math.PI;
      const y0 = Math.cos(phi0);
      const y1 = Math.cos(phi1);
      const r0 = Math.sin(phi0);
      const r1 = Math.sin(phi1);

      for (let segment = 0; segment < segments; segment += 1) {
        const theta0 = (segment / segments) * Math.PI * 2;
        const theta1 = ((segment + 1) / segments) * Math.PI * 2;
        const p00 = [Math.cos(theta0) * r0, y0, Math.sin(theta0) * r0];
        const p10 = [Math.cos(theta1) * r0, y0, Math.sin(theta1) * r0];
        const p11 = [Math.cos(theta1) * r1, y1, Math.sin(theta1) * r1];
        const p01 = [Math.cos(theta0) * r1, y1, Math.sin(theta0) * r1];
        const color = colorAt
          ? colorAt(
              (p00[0] + p10[0] + p11[0]) / 3,
              (p00[1] + p10[1] + p11[1]) / 3,
              (p00[2] + p10[2] + p11[2]) / 3,
              ring,
              segment,
            )
          : [1, 1, 1];

        addVertex(...p00, color);
        addVertex(...p10, color);
        addVertex(...p11, color);
        addVertex(...p00, color);
        addVertex(...p11, color);
        addVertex(...p01, color);
      }
    }

    return createMesh(
      new Float32Array(positions),
      new Float32Array(normals),
      new Float32Array(colors),
    );
  }

  function createDiskMesh(innerRadius, outerRadius, segments) {
    const positions = [];
    const normals = [];
    const colors = [];

    function vertex(x, z) {
      positions.push(x, 0, z);
      normals.push(0, 1, 0);
      colors.push(1, 1, 1);
    }

    for (let i = 0; i < segments; i += 1) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      const x0 = Math.cos(a0);
      const z0 = Math.sin(a0);
      const x1 = Math.cos(a1);
      const z1 = Math.sin(a1);

      vertex(x0 * innerRadius, z0 * innerRadius);
      vertex(x0 * outerRadius, z0 * outerRadius);
      vertex(x1 * outerRadius, z1 * outerRadius);
      vertex(x0 * innerRadius, z0 * innerRadius);
      vertex(x1 * outerRadius, z1 * outerRadius);
      vertex(x1 * innerRadius, z1 * innerRadius);
    }

    return createMesh(
      new Float32Array(positions),
      new Float32Array(normals),
      new Float32Array(colors),
    );
  }

  function createLineMesh(positions) {
    return { positions: new Float32Array(positions), count: positions.length / 3 };
  }

  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.gl = canvas.getContext("webgl", {
        alpha: true,
        antialias: true,
        depth: true,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
      });
      if (!this.gl) throw new Error("WebGL is not available");

      this.width = 0;
      this.height = 0;
      this.program = this.createProgram(
        `
          attribute vec3 aPosition;
          attribute vec3 aNormal;
          attribute vec3 aColor;
          uniform mat4 uProjection;
          uniform mat4 uView;
          uniform mat4 uModel;
          varying vec3 vNormal;
          varying vec3 vColor;

          void main() {
            vec4 worldPosition = uModel * vec4(aPosition, 1.0);
            gl_Position = uProjection * uView * worldPosition;
            vNormal = mat3(uModel) * aNormal;
            vColor = aColor;
          }
        `,
        `
          precision mediump float;
          varying vec3 vNormal;
          varying vec3 vColor;
          uniform vec3 uTint;
          uniform vec3 uLightDirection;
          uniform float uAlpha;

          void main() {
            vec3 normal = normalize(vNormal);
            float diffuse = max(dot(normal, normalize(uLightDirection)), 0.0);
            float skyLight = max(normal.y, 0.0) * 0.12;
            float light = 0.52 + diffuse * 0.52 + skyLight;
            vec3 color = vColor * uTint * light;
            color = pow(color, vec3(0.94));
            gl_FragColor = vec4(color, uAlpha);
          }
        `,
      );

      this.lineProgram = this.createProgram(
        `
          attribute vec3 aPosition;
          uniform mat4 uProjection;
          uniform mat4 uView;
          uniform mat4 uModel;
          void main() {
            gl_Position = uProjection * uView * uModel * vec4(aPosition, 1.0);
          }
        `,
        `
          precision mediump float;
          uniform vec3 uColor;
          uniform float uAlpha;
          void main() {
            gl_FragColor = vec4(uColor, uAlpha);
          }
        `,
      );

      this.locations = {
        position: this.gl.getAttribLocation(this.program, "aPosition"),
        normal: this.gl.getAttribLocation(this.program, "aNormal"),
        color: this.gl.getAttribLocation(this.program, "aColor"),
        projection: this.gl.getUniformLocation(this.program, "uProjection"),
        view: this.gl.getUniformLocation(this.program, "uView"),
        model: this.gl.getUniformLocation(this.program, "uModel"),
        tint: this.gl.getUniformLocation(this.program, "uTint"),
        light: this.gl.getUniformLocation(this.program, "uLightDirection"),
        alpha: this.gl.getUniformLocation(this.program, "uAlpha"),
      };

      this.lineLocations = {
        position: this.gl.getAttribLocation(this.lineProgram, "aPosition"),
        projection: this.gl.getUniformLocation(this.lineProgram, "uProjection"),
        view: this.gl.getUniformLocation(this.lineProgram, "uView"),
        model: this.gl.getUniformLocation(this.lineProgram, "uModel"),
        color: this.gl.getUniformLocation(this.lineProgram, "uColor"),
        alpha: this.gl.getUniformLocation(this.lineProgram, "uAlpha"),
      };

      this.projection = M4.identity();
      this.view = M4.identity();
      this.gl.enable(this.gl.DEPTH_TEST);
      this.gl.depthFunc(this.gl.LEQUAL);
      this.gl.disable(this.gl.CULL_FACE);
      this.gl.clearColor(0, 0, 0, 0);
    }

    createProgram(vertexSource, fragmentSource) {
      const gl = this.gl;
      const compile = (type, source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          const message = gl.getShaderInfoLog(shader);
          gl.deleteShader(shader);
          throw new Error(message || "Shader compilation failed");
        }
        return shader;
      };

      const program = gl.createProgram();
      const vertex = compile(gl.VERTEX_SHADER, vertexSource);
      const fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
      gl.attachShader(program, vertex);
      gl.attachShader(program, fragment);
      gl.linkProgram(program);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) || "Shader linking failed");
      }
      return program;
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.floor(this.canvas.clientWidth * dpr));
      const height = Math.max(1, Math.floor(this.canvas.clientHeight * dpr));
      if (width === this.width && height === this.height) return false;
      this.width = width;
      this.height = height;
      this.canvas.width = width;
      this.canvas.height = height;
      this.gl.viewport(0, 0, width, height);
      return true;
    }

    begin(projection, view) {
      const gl = this.gl;
      this.resize();
      this.projection = projection;
      this.view = view;
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(this.program);
      gl.uniformMatrix4fv(this.locations.projection, false, projection);
      gl.uniformMatrix4fv(this.locations.view, false, view);
      gl.uniform3f(this.locations.light, -0.5, 1.0, 0.52);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
    }

    ensureMesh(mesh) {
      if (mesh.buffer) return;
      const gl = this.gl;
      mesh.buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.STATIC_DRAW);
      mesh.normalBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.normalBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.normals, gl.STATIC_DRAW);
      mesh.colorBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.colorBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.colors, gl.STATIC_DRAW);
    }

    draw(mesh, model, tint, alpha) {
      const gl = this.gl;
      const opacity = alpha === undefined ? 1 : alpha;
      this.ensureMesh(mesh);

      if (opacity < 0.999) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      } else {
        gl.disable(gl.BLEND);
      }

      gl.uniformMatrix4fv(this.locations.model, false, model);
      gl.uniform3fv(this.locations.tint, tint || [1, 1, 1]);
      gl.uniform1f(this.locations.alpha, opacity);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
      gl.enableVertexAttribArray(this.locations.position);
      gl.vertexAttribPointer(this.locations.position, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.normalBuffer);
      gl.enableVertexAttribArray(this.locations.normal);
      gl.vertexAttribPointer(this.locations.normal, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.colorBuffer);
      gl.enableVertexAttribArray(this.locations.color);
      gl.vertexAttribPointer(this.locations.color, 3, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    }

    drawLines(mesh, model, color, alpha) {
      const gl = this.gl;
      if (!mesh.buffer) {
        mesh.buffer = gl.createBuffer();
      }

      gl.useProgram(this.lineProgram);
      gl.uniformMatrix4fv(this.lineLocations.projection, false, this.projection);
      gl.uniformMatrix4fv(this.lineLocations.view, false, this.view);
      gl.uniformMatrix4fv(this.lineLocations.model, false, model);
      gl.uniform3fv(this.lineLocations.color, color || [1, 1, 1]);
      gl.uniform1f(this.lineLocations.alpha, alpha === undefined ? 1 : alpha);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.positions, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(this.lineLocations.position);
      gl.vertexAttribPointer(this.lineLocations.position, 3, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.LINES, 0, mesh.count);
      gl.useProgram(this.program);
    }
  }

  window.MiniGL = {
    M4,
    Renderer,
    createBoxMesh,
    createSphereMesh,
    createDiskMesh,
    createLineMesh,
  };
})();
