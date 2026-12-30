import * as THREE from 'three';

function createRoundedCardShape(width: number, height: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  s.moveTo(-hw + radius, -hh);
  s.lineTo(hw - radius, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + radius);
  s.lineTo(hw, hh - radius);
  s.quadraticCurveTo(hw, hh, hw - radius, hh);
  s.lineTo(-hw + radius, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - radius);
  s.lineTo(-hw, -hh + radius);
  s.quadraticCurveTo(-hw, -hh, -hw + radius, -hh);
  return s;
}

export function createCardEdgeGeometry(width = 2.5, height = 3.5, depth = 0.068, radius = 0.14): THREE.ExtrudeGeometry {
  const shape = createRoundedCardShape(width, height, radius);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.center();
  return geo;
}

export function createCardFaceGeometry(width = 2.5, height = 3.5, radius = 0.135): THREE.ShapeGeometry {
  const shape = createRoundedCardShape(width, height, radius);
  const geo = new THREE.ShapeGeometry(shape, 16);
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv[i * 2] = (x + width / 2) / width;
    uv[i * 2 + 1] = (y + height / 2) / height;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return geo;
}

// Ornate hollow rounded-arch / Victorian portal frame geometry with mitered bevel depth
export function createCardPortalFrameGeometry(
  outerW = 5.4,
  outerH = 7.4,
  border = 0.34,
  depth = 0.28,
  radius = 0.32,
): THREE.ExtrudeGeometry {
  const shape = createRoundedCardShape(outerW, outerH, radius);
  const hole = new THREE.Path();
  const iw = outerW / 2 - border;
  const ih = outerH / 2 - border;
  const ir = Math.max(0.08, radius - border * 0.65);
  hole.moveTo(-iw + ir, -ih);
  hole.lineTo(iw - ir, -ih);
  hole.quadraticCurveTo(iw, -ih, iw, -ih + ir);
  hole.lineTo(iw, ih - ir);
  hole.quadraticCurveTo(iw, ih, iw - ir, ih);
  hole.lineTo(-iw + ir, ih);
  hole.quadraticCurveTo(-iw, ih, -iw, ih - ir);
  hole.lineTo(-iw, -ih + ir);
  hole.quadraticCurveTo(-iw, -ih, -iw + ir, -ih);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 3,
    curveSegments: 16,
  });
  geo.center();
  return geo;
}

// Gothic pointed lancet arch slab (used in Hearts rotunda colonnade & Clubs vaulting)
export function createGothicArchFrameGeometry(
  width = 4.2,
  height = 8.4,
  thickness = 0.55,
  depth = 0.65,
): THREE.ExtrudeGeometry {
  const hw = width / 2;
  const s = new THREE.Shape();
  s.moveTo(-hw, 0);
  s.lineTo(-hw, height * 0.58);
  s.quadraticCurveTo(-hw, height * 0.86, 0, height);
  s.quadraticCurveTo(hw, height * 0.86, hw, height * 0.58);
  s.lineTo(hw, 0);
  s.lineTo(hw - thickness, 0);
  s.lineTo(hw - thickness, height * 0.56);
  s.quadraticCurveTo(hw - thickness, height * 0.8, 0, height - thickness * 1.15);
  s.quadraticCurveTo(-hw + thickness, height * 0.8, -hw + thickness, height * 0.56);
  s.lineTo(-hw + thickness, 0);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 14,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

export function createSpadeSculptureGeometry(scale = 1, depth = 0.24): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 1.16 * scale);
  s.bezierCurveTo(0.25 * scale, 0.65 * scale, 1.12 * scale, 0.12 * scale, 0.92 * scale, -0.48 * scale);
  s.bezierCurveTo(0.78 * scale, -0.86 * scale, 0.30 * scale, -0.82 * scale, 0.14 * scale, -0.48 * scale);
  s.quadraticCurveTo(0.18 * scale, -0.90 * scale, 0.48 * scale, -1.08 * scale);
  s.lineTo(-0.48 * scale, -1.08 * scale);
  s.quadraticCurveTo(-0.18 * scale, -0.90 * scale, -0.14 * scale, -0.48 * scale);
  s.bezierCurveTo(-0.30 * scale, -0.82 * scale, -0.78 * scale, -0.86 * scale, -0.92 * scale, -0.48 * scale);
  s.bezierCurveTo(-1.12 * scale, 0.12 * scale, -0.25 * scale, 0.65 * scale, 0, 1.16 * scale);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.08 * scale,
    bevelSize: 0.06 * scale,
    bevelSegments: 4,
    curveSegments: 24,
  });
  geo.center();
  return geo;
}

export function createHeartSculptureGeometry(scale = 1, depth = 0.36): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -1.02 * scale);
  s.bezierCurveTo(0.98 * scale, -0.34 * scale, 1.12 * scale, 0.68 * scale, 0.46 * scale, 0.82 * scale);
  s.bezierCurveTo(0.14 * scale, 0.88 * scale, 0.04 * scale, 0.56 * scale, 0, 0.38 * scale);
  s.bezierCurveTo(-0.04 * scale, 0.56 * scale, -0.14 * scale, 0.88 * scale, -0.46 * scale, 0.82 * scale);
  s.bezierCurveTo(-1.12 * scale, 0.68 * scale, -0.98 * scale, -0.34 * scale, 0, -1.02 * scale);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.12 * scale,
    bevelSize: 0.08 * scale,
    bevelSegments: 4,
    curveSegments: 24,
  });
  geo.center();
  return geo;
}

export function createClubSculptureGeometry(scale = 1, depth = 0.28): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  // Continuous cubic-bezier trefoil contour so ExtrudeGeometry triangulates cleanly
  s.moveTo(-0.34 * scale, -1.04 * scale);
  s.quadraticCurveTo(-0.14 * scale, -0.68 * scale, -0.14 * scale, -0.26 * scale);
  s.bezierCurveTo(-0.30 * scale, -0.58 * scale, -0.88 * scale, -0.56 * scale, -0.92 * scale, -0.10 * scale);
  s.bezierCurveTo(-0.96 * scale, 0.34 * scale, -0.44 * scale, 0.50 * scale, -0.24 * scale, 0.24 * scale);
  s.bezierCurveTo(-0.56 * scale, 0.54 * scale, -0.48 * scale, 1.06 * scale, 0, 1.06 * scale);
  s.bezierCurveTo(0.48 * scale, 1.06 * scale, 0.56 * scale, 0.54 * scale, 0.24 * scale, 0.24 * scale);
  s.bezierCurveTo(0.44 * scale, 0.50 * scale, 0.96 * scale, 0.34 * scale, 0.92 * scale, -0.10 * scale);
  s.bezierCurveTo(0.88 * scale, -0.56 * scale, 0.30 * scale, -0.58 * scale, 0.14 * scale, -0.26 * scale);
  s.quadraticCurveTo(0.14 * scale, -0.68 * scale, 0.34 * scale, -1.04 * scale);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.08 * scale,
    bevelSize: 0.05 * scale,
    bevelSegments: 3,
    curveSegments: 22,
  });
  geo.center();
  return geo;
}

// Curved sculptural single rose petal for roses and instanced petal vortices
export function createRosePetalGeometry(width = 0.36, length = 0.44, curl = 0.16): THREE.BufferGeometry {
  const segX = 6;
  const segY = 8;
  const geo = new THREE.PlaneGeometry(width, length, segX, segY);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const u = x / (width / 2);
    // Clamp to avoid negative zero floating-point values causing NaN in Math.pow
    const v = THREE.MathUtils.clamp((y + length / 2) / length, 0, 1);

    const taper = Math.sin(Math.pow(v, 0.58) * Math.PI * 0.9);
    const nx = x * (0.42 + 0.78 * taper);

    // Gentle inward cup with delicate outward lip roll near tip
    const cup = -(u * u) * 0.095 * Math.sin(v * Math.PI);
    const belly = -Math.sin(v * Math.PI) * 0.065;
    const tipRoll = v > 0.68 ? Math.pow((v - 0.68) / 0.32, 2) * (1 - u * u * 0.35) * curl : 0;

    pos.setXYZ(i, nx, v * length, cup + belly + tipRoll);
  }
  geo.computeVertexNormals();
  return geo;
}

// Thin faceted beveled shard representing broken card fragments
export function createCardShardGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.35, -0.25);
  s.lineTo(0.42, -0.18);
  s.lineTo(0.18, 0.46);
  s.lineTo(-0.22, 0.28);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 1,
  });
  geo.center();
  return geo;
}

// Organic tapering gothic tree trunk/limb for The Forgotten Forest
export function createTwistedBranchGeometry(
  points: THREE.Vector3[],
  baseRadius: number,
  tipRadius: number,
  tubularSegments = 26,
  radialSegments = 8,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const p = curve.getPointAt(t);
    const radius = THREE.MathUtils.lerp(baseRadius, tipRadius, Math.pow(t, 0.78));
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= radialSegments; j++) {
      const a = (j / radialSegments) * Math.PI * 2;
      const flute = 1 + Math.sin(a * 3 + t * 5.0) * 0.08 * (1 - t * 0.6);
      const r = radius * flute;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      positions.push(
        p.x + r * (cos * N.x + sin * B.x),
        p.y + r * (cos * N.y + sin * B.y),
        p.z + r * (cos * N.z + sin * B.z),
      );
      uvs.push(j / radialSegments, t * 4);
    }
  }

  const stride = radialSegments + 1;
  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + j + 1;
      const d = i * stride + j + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
