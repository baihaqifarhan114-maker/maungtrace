import * as THREE from "three";

// Skema jaringan feedstock: node kolektor -> arus -> kilang.
// Gaya gambar teknis (light): garis tipis, node kecil, tanpa glow/gradient.
const W = 10, H = 6;
const COL = {
  ok: 0x1f4d3d,      // terkontrak + ISCC
  pend: 0xc8873a,    // terkontrak, ISCC pending
  idle: 0xa9a093,    // belum terkontrak
  plant: 0x1c1b19,   // kilang
  grid: 0xdcd3c4,
  line: 0x8a8175,
};

const toWorld = (x, y) => new THREE.Vector3((x - 0.5) * W, (0.5 - y) * H, 0);

export class MapScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    this.camera.position.set(0, -0.6, 12);
    this.camera.lookAt(0, 0, 0);

    this.root = new THREE.Group();
    this.root.rotation.x = -0.16; // kemiringan halus, bukan perspektif dramatis
    this.scene.add(this.root);

    const grid = new THREE.GridHelper(14, 28, COL.grid, COL.grid);
    grid.rotation.x = Math.PI / 2;
    grid.position.z = -0.06;
    grid.material.transparent = true;
    grid.material.opacity = 0.7;
    this.root.add(grid);

    this.flowGroup = new THREE.Group();
    this.nodeGroup = new THREE.Group();
    this.root.add(this.flowGroup, this.nodeGroup);

    this.flows = [];
    this.nodes = [];
    this.selectedId = null;
    this.clock = new THREE.Clock();
    this._raf = null;
    this._onResize = () => this._resize();
    window.addEventListener("resize", this._onResize);
  }

  _node(pos, color, r, ring) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.CircleGeometry(r, 32),
      new THREE.MeshBasicMaterial({ color })
    );
    g.add(core);
    if (ring) {
      const rg = new THREE.Mesh(
        new THREE.RingGeometry(r * 1.9, r * 2.05, 40),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55 })
      );
      g.add(rg);
      g.userData.ring = rg;
    }
    g.position.copy(pos);
    g.userData.core = core;
    return g;
  }

  setData(collectors, refinery, selectedId) {
    this.selectedId = selectedId;
    this._clear(this.nodeGroup);
    this._clear(this.flowGroup);
    this.flows = []; this.nodes = [];

    const ref = toWorld(refinery.x, refinery.y);

    // kilang: kotak kecil (bukan bola bercahaya)
    const plant = new THREE.Group();
    plant.add(new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.42),
      new THREE.MeshBasicMaterial({ color: COL.plant })
    ));
    const outline = new THREE.Mesh(
      new THREE.RingGeometry(0.36, 0.375, 4),
      new THREE.MeshBasicMaterial({ color: COL.plant, transparent: true, opacity: 0.5 })
    );
    outline.rotation.z = Math.PI / 4;
    plant.add(outline);
    plant.position.copy(ref);
    this.nodeGroup.add(plant);

    collectors.forEach((c) => {
      const pos = toWorld(c.x, c.y);
      const color = c.contracted ? (c.iscc === "certified" ? COL.ok : COL.pend) : COL.idle;
      const isSel = c.id === selectedId;
      const n = this._node(pos, color, isSel ? 0.13 : 0.095, isSel);
      this.nodeGroup.add(n);
      this.nodes.push({ id: c.id, group: n });

      if (c.contracted) {
        const mid = new THREE.Vector3((pos.x + ref.x) / 2, (pos.y + ref.y) / 2 + 0.45, 0);
        const curve = new THREE.QuadraticBezierCurve3(pos.clone(), mid, ref.clone());
        const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(48));
        const line = new THREE.Line(geo, new THREE.LineBasicMaterial({
          color: COL.line, transparent: true, opacity: isSel ? 0.75 : 0.35,
        }));
        this.flowGroup.add(line);

        // penanda arus: titik kecil rata, bergerak pelan
        const dot = new THREE.Mesh(
          new THREE.CircleGeometry(0.045, 16),
          new THREE.MeshBasicMaterial({ color })
        );
        this.flowGroup.add(dot);
        this.flows.push({ curve, dot, offset: Math.random(), speed: 0.1 + Math.random() * 0.05 });
      }
    });
  }

  start() {
    if (this._raf) return;
    const loop = () => {
      this._raf = requestAnimationFrame(loop);
      const t = this.clock.getElapsedTime();
      this.flows.forEach((f) => {
        const tt = (t * f.speed + f.offset) % 1;
        f.dot.position.copy(f.curve.getPoint(tt));
      });
      this.nodes.forEach((n) => {
        const ring = n.group.userData.ring;
        if (ring) ring.scale.setScalar(1 + Math.sin(t * 1.8) * 0.06);
      });
      this.renderer.render(this.scene, this.camera);
    };
    loop();
  }

  _resize() {
    const el = this.canvas.parentElement;
    if (!el) return;
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  resize() { this._resize(); }

  _clear(group) {
    for (let i = group.children.length - 1; i >= 0; i--) {
      const c = group.children[i];
      group.remove(c);
      c.traverse?.((o) => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
      c.geometry?.dispose?.();
      c.material?.dispose?.();
    }
  }

  dispose() {
    cancelAnimationFrame(this._raf);
    this._raf = null;
    window.removeEventListener("resize", this._onResize);
    this._clear(this.nodeGroup);
    this._clear(this.flowGroup);
    this.renderer.dispose();
  }
}
