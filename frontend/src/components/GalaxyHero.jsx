import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  MathUtils,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
} from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";
import Avatar from "./Avatar.jsx";
import "./GalaxyHero.css";

const WEBGL_OPTIONS = {
  alpha: false,
  antialias: false,
  powerPreference: "high-performance",
};

const particleVertexShader = `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uGravity;
  uniform vec2 uCore;
  uniform vec2 uPointer;
  uniform vec2 uViewport;
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  attribute vec3 aColor;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float radius = length(p.xy);
    float rotation = uTime * aSpeed;
    float cosine = cos(rotation);
    float sine = sin(rotation);
    p.xy = mat2(cosine, -sine, sine, cosine) * p.xy;
    p.xy += uCore;

    vec2 cursor = uPointer * uViewport * 0.5;
    vec2 pull = cursor - p.xy;
    float influence = exp(-length(pull) * 9.0) * uGravity;
    p.xy -= normalize(pull + vec2(0.0001)) * influence * 0.12;

    vec4 viewPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * viewPosition;
    float coreBoost = exp(-radius * 2.7);
    gl_PointSize = clamp(aSize * 3.0 * (1.0 + coreBoost * 0.65) * uPixelRatio, 2.0, 24.0);
    vColor = aColor;
    vAlpha = 0.34 + 0.34 * (0.5 + 0.5 * sin(uTime * 1.7 + aPhase));
  }
`;

const particleFragmentShader = `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 point = gl_PointCoord - 0.5;
    float distanceFromCenter = length(point) * 2.0;
    float glow = exp(-distanceFromCenter * distanceFromCenter * 5.2);
    float core = exp(-distanceFromCenter * distanceFromCenter * 20.0);
    float alpha = (glow * 0.18 + core * 0.28) * vAlpha;
    if (alpha < 0.025) discard;
    gl_FragColor = vec4(vColor * (0.48 + core * 0.46), alpha);
  }
`;

const coreVertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const coreFragmentShader = `
  varying vec2 vUv;
  uniform float uTime;
  uniform float uIntensity;
  void main() {
    float radius = length(vUv - 0.5) * 2.0;
    float bloom = exp(-radius * 4.0) * 0.24;
    float corona = exp(-pow((radius - 0.28) * 10.0, 2.0)) * 0.13;
    float star = exp(-radius * 76.0) * 1.35;
    float pulse = 0.94 + 0.06 * sin(uTime * 1.2);
    vec3 cool = vec3(0.38, 0.68, 1.0);
    vec3 warm = vec3(1.0, 0.76, 0.56);
    vec3 color = mix(cool, warm, smoothstep(0.05, 0.34, vUv.x));
    vec3 result = mix(color, vec3(1.0), 1.0 - smoothstep(0.025, 0.42, radius));
    gl_FragColor = vec4(result * uIntensity, (bloom + corona + star) * pulse * uIntensity);
  }
`;

function makeParticleGeometry(count) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);
  const palette = ["#8ebeff", "#b8dcff", "#ffc797", "#e7f3ff"].map(
    (hex) => new Color(hex),
  );
  const random = () => Math.random();

  for (let index = 0; index < count; index += 1) {
    const thread = index % 12;
    const arm = thread % 3;
    const lane = Math.floor(thread / 3) - 1.5;
    const radius = Math.pow(random(), 0.72);
    const spiralAngle =
      (arm * Math.PI * 2) / 3 + Math.log(radius + 0.055) * 2.05 + lane * 0.028;
    const spread = (random() - 0.5) * (0.045 + radius * 0.11);
    const particleRadius =
      radius * (0.96 + (random() - 0.5) * 0.045) +
      lane * (0.006 + radius * 0.018);
    const angle = spiralAngle + spread;
    positions[index * 3] = Math.cos(angle) * particleRadius;
    positions[index * 3 + 1] = Math.sin(angle) * particleRadius * 0.74;
    positions[index * 3 + 2] = (random() - 0.5) * 0.18;

    const colorRoll = random();
    const color =
      palette[
        colorRoll < 0.34 ? 0 : colorRoll < 0.64 ? 1 : colorRoll < 0.79 ? 2 : 3
      ];
    colors[index * 3] = color.r;
    colors[index * 3 + 1] = color.g;
    colors[index * 3 + 2] = color.b;
    const brightAccent = random() < 0.08;
    sizes[index] = brightAccent
      ? 5.2 + radius * 3.2 + random() * 2.8
      : 0.8 + radius * 1.05 + random() * 0.55;
    phases[index] = random() * Math.PI * 2;
    // Keep every lane turning the same direction so the arms stay visibly spiral-shaped.
    speeds[index] = 0.019 + (1 - radius) * 0.006;
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("aColor", new BufferAttribute(colors, 3));
  geometry.setAttribute("aSize", new BufferAttribute(sizes, 1));
  geometry.setAttribute("aPhase", new BufferAttribute(phases, 1));
  geometry.setAttribute("aSpeed", new BufferAttribute(speeds, 1));
  geometry.computeBoundingSphere();
  return geometry;
}

function makeBackdropGeometry(count) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const palette = ["#8ebeff", "#b8dcff", "#e7f3ff", "#ffc797"].map(
    (hex) => new Color(hex),
  );
  for (let index = 0; index < count; index += 1) {
    positions[index * 3] = Math.random() - 0.5;
    positions[index * 3 + 1] = Math.random() - 0.5;
    positions[index * 3 + 2] = 0;
    const colorRoll = Math.random();
    const color =
      palette[
        colorRoll < 0.35 ? 0 : colorRoll < 0.7 ? 1 : colorRoll < 0.96 ? 2 : 3
      ];
    const brightness = 0.32 + Math.random() * 0.54;
    colors[index * 3] = color.r * brightness;
    colors[index * 3 + 1] = color.g * brightness;
    colors[index * 3 + 2] = color.b * brightness;
    sizes[index] = 0.8 + Math.random() * 1.6;
    phases[index] = Math.random() * Math.PI * 2;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("color", new BufferAttribute(colors, 3));
  geometry.setAttribute("aSize", new BufferAttribute(sizes, 1));
  geometry.setAttribute("aPhase", new BufferAttribute(phases, 1));
  return geometry;
}

const backdropVertexShader = `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uGravity;
  uniform vec2 uPointer;
  attribute float aSize;
  attribute float aPhase;
  attribute vec3 color;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    vec2 pull = uPointer * 0.5 - p.xy;
    float influence = exp(-length(pull) * 32.0) * uGravity;
    p.xy -= normalize(pull + vec2(0.0001)) * influence * 0.025;
    vec4 viewPosition = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * viewPosition;
    gl_PointSize = clamp(aSize * uPixelRatio * (1.0 + influence * 1.6), 1.0, 6.0);
    vColor = color;
    vAlpha = 0.3 + 0.18 * (0.5 + 0.5 * sin(uTime * 0.8 + aPhase));
  }
`;

const backdropFragmentShader = `
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float distanceFromCenter = length(gl_PointCoord - 0.5) * 2.0;
    float glow = exp(-distanceFromCenter * distanceFromCenter * 7.0);
    if (glow * vAlpha < 0.035) discard;
    gl_FragColor = vec4(vColor, glow * vAlpha);
  }
`;

function GalaxyScene({ count, lowTier, pointerRef, reducedMotion }) {
  const { gl, size, viewport } = useThree();
  const points = useRef(null);
  const backdrop = useRef(null);
  const core = useRef(null);
  const currentCore = useRef(new Vector2());
  const smoothPointer = useRef(new Vector2());
  const gravity = useRef(0);
  const geometry = useMemo(() => makeParticleGeometry(count), [count]);
  const backdropGeometry = useMemo(
    () => makeBackdropGeometry(lowTier ? 240 : 520),
    [lowTier],
  );
  const backdropMaterial = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: 1 },
          uGravity: { value: 0 },
          uPointer: { value: new Vector2() },
        },
        vertexShader: backdropVertexShader,
        fragmentShader: backdropFragmentShader,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [],
  );
  const coreGeometry = useMemo(() => new PlaneGeometry(3.5, 3.5), []);
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: 1 },
          uGravity: { value: 0 },
          uCore: { value: new Vector2() },
          uPointer: { value: new Vector2(0, 0) },
          uViewport: { value: new Vector2(1, 1) },
        },
        vertexShader: particleVertexShader,
        fragmentShader: particleFragmentShader,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [],
  );
  const coreMaterial = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uIntensity: { value: lowTier ? 0.88 : 1.12 },
        },
        vertexShader: coreVertexShader,
        fragmentShader: coreFragmentShader,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    [lowTier],
  );

  useEffect(() => {
    const previousToneMapping = gl.toneMapping;
    const previousExposure = gl.toneMappingExposure;
    gl.toneMapping = ACESFilmicToneMapping;
    gl.toneMappingExposure = 1;
    return () => {
      gl.toneMapping = previousToneMapping;
      gl.toneMappingExposure = previousExposure;
    };
  }, [gl]);

  useEffect(
    () => () => {
      geometry.dispose();
      backdropGeometry.dispose();
      backdropMaterial.dispose();
      coreGeometry.dispose();
      material.dispose();
      coreMaterial.dispose();
    },
    [
      backdropGeometry,
      backdropMaterial,
      coreGeometry,
      coreMaterial,
      geometry,
      material,
    ],
  );

  useFrame((state, delta) => {
    const aspect = size.width / Math.max(size.height, 1);
    const narrow = aspect < 0.72;
    const pointer = pointerRef.current;
    const targetGravity = pointer.active && !reducedMotion ? 1 : 0;
    gravity.current = MathUtils.damp(
      gravity.current,
      targetGravity,
      3.6,
      delta,
    );
    smoothPointer.current.x = MathUtils.damp(
      smoothPointer.current.x,
      reducedMotion ? 0 : pointer.x,
      7,
      delta,
    );
    smoothPointer.current.y = MathUtils.damp(
      smoothPointer.current.y,
      reducedMotion ? 0 : pointer.y,
      7,
      delta,
    );

    currentCore.current.x = MathUtils.damp(
      currentCore.current.x,
      0,
      2.8,
      delta,
    );
    currentCore.current.y = MathUtils.damp(
      currentCore.current.y,
      0,
      2.8,
      delta,
    );

    if (points.current) {
      const scaleX = viewport.width * (narrow ? 0.43 : 0.255);
      const scaleY = viewport.height * 0.62;
      points.current.position.set(0, 0, 0);
      points.current.scale.set(scaleX, scaleY, 1);
      material.uniforms.uTime.value = reducedMotion
        ? 0
        : state.clock.elapsedTime;
      material.uniforms.uPixelRatio.value = gl.getPixelRatio();
      material.uniforms.uGravity.value = gravity.current;
      material.uniforms.uCore.value.set(
        currentCore.current.x / scaleX,
        currentCore.current.y / scaleY,
      );
      material.uniforms.uPointer.value.copy(smoothPointer.current);
      material.uniforms.uViewport.value.set(
        viewport.width / scaleX,
        viewport.height / scaleY,
      );
    }
    if (backdrop.current) {
      backdrop.current.position.set(0, 0, -0.5);
      backdrop.current.scale.set(viewport.width, viewport.height, 1);
      backdropMaterial.uniforms.uTime.value = reducedMotion
        ? 0
        : state.clock.elapsedTime;
      backdropMaterial.uniforms.uPixelRatio.value = gl.getPixelRatio();
      backdropMaterial.uniforms.uGravity.value = gravity.current;
      backdropMaterial.uniforms.uPointer.value.copy(smoothPointer.current);
    }
    if (core.current) {
      core.current.position.set(
        currentCore.current.x,
        currentCore.current.y,
        0.18,
      );
      coreMaterial.uniforms.uTime.value = reducedMotion
        ? 0
        : state.clock.elapsedTime;
    }
  });

  return (
    <>
      <points
        ref={backdrop}
        geometry={backdropGeometry}
        material={backdropMaterial}
        frustumCulled={false}
        renderOrder={-1}
        dispose={null}
      />
      <points
        ref={points}
        geometry={geometry}
        material={material}
        frustumCulled={false}
        dispose={null}
      />
      <mesh
        ref={core}
        geometry={coreGeometry}
        material={coreMaterial}
        renderOrder={2}
        dispose={null}
      />
    </>
  );
}

function BloomComposer({ lowTier }) {
  const { gl, scene, camera, size } = useThree();
  const bloomPass = useMemo(
    () =>
      new UnrealBloomPass(new Vector2(1, 1), lowTier ? 0.22 : 0.26, 0.38, 0.88),
    [lowTier],
  );
  const renderPass = useMemo(
    () => new RenderPass(scene, camera),
    [scene, camera],
  );
  const outputPass = useMemo(() => new OutputPass(), []);
  const composer = useMemo(() => {
    const instance = new EffectComposer(gl);
    instance.addPass(renderPass);
    instance.addPass(bloomPass);
    instance.addPass(outputPass);
    return instance;
  }, [bloomPass, gl, outputPass, renderPass]);

  useEffect(() => {
    composer.setPixelRatio(gl.getPixelRatio());
    composer.setSize(size.width, size.height);
  }, [composer, gl, size.height, size.width]);

  useEffect(
    () => () => {
      composer.dispose();
      bloomPass.dispose();
      outputPass.dispose();
    },
    [bloomPass, composer, outputPass],
  );

  useFrame((_state, delta) => composer.render(delta), 1);
  return null;
}

export default function GalaxyHero({ portraits = [] }) {
  const host = useRef(null);
  const profileLayer = useRef(null);
  const pointer = useRef({ x: 0, y: 0, active: false });
  const profileElapsed = useRef(0);
  const reducedMotion = useReducedMotion();
  const [inView, setInView] = useState(false);
  const [tabVisible, setTabVisible] = useState(
    () =>
      typeof document === "undefined" || document.visibilityState === "visible",
  );
  const [lowTier, setLowTier] = useState(
    () =>
      typeof window !== "undefined" &&
      ((window.navigator.hardwareConcurrency || 8) <= 4 ||
        window.innerWidth < 720),
  );
  const count = lowTier ? 20000 : 32000;
  const running = inView && tabVisible;
  const frameloop = running ? (reducedMotion ? "demand" : "always") : "never";
  const dpr = lowTier ? 1 : [1, 2];

  useEffect(() => {
    const element = host.current;
    if (!element) return undefined;
    let lastX = null;
    let lastY = null;
    let movementTimeout = 0;
    const stopMovement = () => {
      window.clearTimeout(movementTimeout);
      pointer.current.active = false;
    };
    const onPointerMove = (event) => {
      const bounds = element.getBoundingClientRect();
      const moved =
        lastX === null ||
        Math.hypot(event.clientX - lastX, event.clientY - lastY) > 0.5;
      lastX = event.clientX;
      lastY = event.clientY;
      pointer.current = {
        x: ((event.clientX - bounds.left) / Math.max(bounds.width, 1)) * 2 - 1,
        y: 1 - ((event.clientY - bounds.top) / Math.max(bounds.height, 1)) * 2,
        active: moved || pointer.current.active,
      };
      if (moved) {
        window.clearTimeout(movementTimeout);
        movementTimeout = window.setTimeout(stopMovement, 90);
      }
    };
    const onPointerLeave = () => {
      lastX = null;
      lastY = null;
      stopMovement();
    };
    const onPointerEnd = () => {
      lastX = null;
      lastY = null;
      stopMovement();
    };
    element.addEventListener("pointermove", onPointerMove, { passive: true });
    element.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("pointerup", onPointerEnd, { passive: true });
    window.addEventListener("pointercancel", onPointerEnd, { passive: true });
    return () => {
      element.removeEventListener("pointermove", onPointerMove);
      element.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("pointerup", onPointerEnd);
      window.removeEventListener("pointercancel", onPointerEnd);
      window.clearTimeout(movementTimeout);
    };
  }, []);

  useEffect(() => {
    const element = host.current;
    const layer = profileLayer.current;
    if (!element || !layer) return undefined;
    const nodes = Array.from(layer.querySelectorAll("[data-galaxy-index]"));
    let animationFrame = 0;
    let previousTime = 0;
    let cursorEnergy = 0;

    const update = (timestamp) => {
      const delta = previousTime
        ? Math.min((timestamp - previousTime) / 1000, 0.05)
        : 0;
      previousTime = timestamp;
      const paused =
        layer.matches(":hover") || layer.contains(document.activeElement);
      if (!reducedMotion && !paused) profileElapsed.current += delta;
      const { width, height } = element.getBoundingClientRect();
      const targetEnergy = pointer.current.active && !reducedMotion ? 1 : 0;
      cursorEnergy +=
        (targetEnergy - cursorEnergy) * (1 - Math.exp(-delta * 5));
      const cursorX = pointer.current.x * width * 0.5;
      const cursorY = -pointer.current.y * height * 0.5;
      const orbitCount = Math.max(nodes.length, 1);

      nodes.forEach((node, index) => {
        const arm = index % 3;
        const armIndex = Math.floor(index / 3);
        const armCount = Math.ceil(orbitCount / 3);
        const radius = 0.2 + ((armIndex + 0.5) / armCount) * 0.74;
        const angle =
          (arm * Math.PI * 2) / 3 +
          Math.log(radius + 0.055) * 2.05 +
          profileElapsed.current * (0.019 + (1 - radius) * 0.006);
        const narrow = width / Math.max(height, 1) < 0.72;
        let x = Math.cos(angle) * radius * width * (narrow ? 0.43 : 0.255);
        let y = Math.sin(angle) * radius * height * 0.459;
        const pullX = cursorX - x;
        const pullY = cursorY - y;
        const reach = Math.min(width, height) * 0.055;
        const influence =
          Math.exp(-Math.hypot(pullX, pullY) / Math.max(reach, 1)) *
          cursorEnergy;
        x -= pullX * influence * 0.025;
        y -= pullY * influence * 0.025;
        node.style.setProperty("--profile-x", `${x}px`);
        node.style.setProperty("--profile-y", `${y}px`);
        node.style.setProperty("--profile-scale", `${0.88 + radius * 0.42}`);
      });

      if (running && !reducedMotion)
        animationFrame = requestAnimationFrame(update);
    };

    update(0);
    const resizeObserver = new ResizeObserver(() => {
      if (!running || reducedMotion) update(0);
    });
    resizeObserver.observe(element);
    if (running && !reducedMotion)
      animationFrame = requestAnimationFrame(update);
    return () => {
      cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
    };
  }, [portraits.length, reducedMotion, running]);

  useEffect(() => {
    const element = host.current;
    if (!element) return undefined;
    if (!("IntersectionObserver" in window)) {
      setInView(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const updateVisibility = () =>
      setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", updateVisibility);
    return () =>
      document.removeEventListener("visibilitychange", updateVisibility);
  }, []);

  useEffect(() => {
    const updateTier = () =>
      setLowTier(
        (window.navigator.hardwareConcurrency || 8) <= 4 ||
          window.innerWidth < 720,
      );
    window.addEventListener("resize", updateTier, { passive: true });
    return () => window.removeEventListener("resize", updateTier);
  }, []);

  const fallback = (
    <div
      className="galaxy-webgl-fallback"
      role="img"
      aria-label="Static glowing galaxy illustration"
    />
  );

  return (
    <section
      ref={host}
      className="galaxy-hero"
      aria-label="DevConnect community introduction"
    >
      <Canvas
        className="galaxy-canvas"
        orthographic
        camera={{ position: [0, 0, 20], zoom: 70 }}
        dpr={dpr}
        frameloop={frameloop}
        gl={WEBGL_OPTIONS}
        fallback={fallback}
      >
        <GalaxyScene
          count={count}
          lowTier={lowTier}
          pointerRef={pointer}
          reducedMotion={reducedMotion}
        />
        <BloomComposer lowTier={lowTier} />
      </Canvas>
      <div className="galaxy-vignette" aria-hidden="true" />
      <h1 className="galaxy-side-heading">
        <span>Developer</span>
        <span>Community</span>
      </h1>
      <nav
        ref={profileLayer}
        className="galaxy-profiles"
        aria-label="Featured developer profiles"
      >
        {portraits.slice(0, 20).map((person, index) => {
          return (
            <Link
              className="galaxy-profile"
              to={`/profile/${person.id}`}
              aria-label={`View ${person.name}'s profile`}
              data-galaxy-index={index}
              key={person.id}
            >
              <span className="galaxy-profile-photo">
                <Avatar src={person.avatarUrl} name={person.name} alt="" />
              </span>
              <span className="galaxy-profile-name">{person.name}</span>
            </Link>
          );
        })}
      </nav>
    </section>
  );
}
