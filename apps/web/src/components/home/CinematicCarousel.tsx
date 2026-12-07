"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Renderer,
  Camera,
  Transform,
  Texture,
  Program,
  Mesh,
  Geometry,
  type OGLRenderingContext,
} from "ogl";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CustomEase } from "gsap/CustomEase";
import { type MotionValue } from "framer-motion";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export interface ParticleUserData {
  baseAngle: number;
  angleSpan: number;
  baseY: number;
  speed: number;
  radiusX: number;
  radiusZ: number;
}

export interface ParticleMesh extends Mesh {
  userData?: ParticleUserData;
}

export const cylinderConfig = {
  radius: 2.5,
  height: 2,
  radialSegments: 64,
  heightSegments: 1,
};

export const particleConfig = {
  numParticles: 12,
  particleRadius: cylinderConfig.radius,
  segments: 20,
  angleSpan: 0.3,
};

export const imageConfig = {
  width: 1024,
  height: 1024,
};

// Shaders: vertex maintains upright world orientation; fragment shifts UV smoothly around the perimeter
export const cylinderVertex = /* glsl */ `
  attribute vec2 uv;
  attribute vec3 position;
  
  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  
  varying vec2 vUv;
  
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const cylinderFragment = /* glsl */ `
  precision highp float;

  uniform sampler2D tMap;
  uniform float uDarkness;
  uniform float uUvOffset;

  varying vec2 vUv;

  void main() {
    vec2 uv = vec2(fract(vUv.x + uUvOffset), vUv.y);
    vec4 tex = texture2D(tMap, uv);
    tex.rgb *= (1.0 - uDarkness);
    gl_FragColor = tex;
  }
`;

export const particleVertex = /* glsl */ `
  attribute vec3 position;
  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  uniform float uAngleOffset;
  uniform float uEllipseRatio;
  uniform float uScale;
  
  void main() {
    float c = cos(uAngleOffset);
    float s = sin(uAngleOffset);
    vec3 pos = vec3(
      (position.x * c - position.z * uEllipseRatio * s) * uScale,
      position.y,
      ((position.x / uEllipseRatio) * s + position.z * c) * uScale
    );
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

export const particleFragment = /* glsl */ `
  precision highp float;
  uniform vec3 uColor;
  uniform float uOpacity;
  
  void main() {
    gl_FragColor = vec4(uColor, uOpacity);
  }
`;

// Helper: draw image with cover aspect ratio onto canvas
export function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  targetAspectRatio?: number
) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const targetRatio = targetAspectRatio ?? w / h;
  let sourceX = 0;
  let sourceY = 0;
  let sourceWidth = img.naturalWidth;
  let sourceHeight = img.naturalHeight;

  if (imgRatio > targetRatio) {
    sourceWidth = img.naturalHeight * targetRatio;
    sourceX = (img.naturalWidth - sourceWidth) / 2;
  } else {
    sourceHeight = img.naturalWidth / targetRatio;
    sourceY = (img.naturalHeight - sourceHeight) / 2;
  }

  ctx.save();
  ctx.translate(x, y + h);
  ctx.scale(1, -1);
  ctx.drawImage(img, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, w, h);
  ctx.restore();
}

// Generate an elliptical cylinder geometry with widened horizontal sides (radiusX > radiusZ)
export function createCylinderGeometry(
  gl: OGLRenderingContext,
  config: {
    radiusX: number;
    radiusZ: number;
    height: number;
    radialSegments: number;
    heightSegments: number;
  }
) {
  const { radiusX, radiusZ, height, radialSegments, heightSegments } = config;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let y = 0; y <= heightSegments; y++) {
    const v = y / heightSegments;
    const yPos = (v - 0.5) * height;
    for (let x = 0; x <= radialSegments; x++) {
      const u = x / radialSegments;
      const theta = u * Math.PI * 2;
      const xPos = Math.cos(theta) * radiusX;
      const zPos = Math.sin(theta) * radiusZ;
      positions.push(xPos, yPos, zPos);
      uvs.push(u, 1 - v);
    }
  }

  for (let y = 0; y < heightSegments; y++) {
    for (let x = 0; x < radialSegments; x++) {
      const a = y * (radialSegments + 1) + x;
      const b = a + radialSegments + 1;
      const c = a + 1;
      const d = b + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  return new Geometry(gl, {
    position: { size: 3, data: new Float32Array(positions) },
    uv: { size: 2, data: new Float32Array(uvs) },
    index: { data: new Uint16Array(indices) },
  });
}

// Create animated particle arc ribbons that orbit the elliptical cylinder
export function createParticleGeometry(
  gl: OGLRenderingContext,
  config: typeof particleConfig,
  index: number,
  height: number,
  ellipseRatio: number = 1.5
) {
  const { numParticles, particleRadius, segments, angleSpan } = config;
  const linePositions: number[] = [];
  const startAngle = (index / numParticles) * Math.PI * 2;
  const isTopHalf = index < numParticles / 2;
  const yPosition = isTopHalf
    ? height * 0.7 + Math.random() * height * 0.3
    : -height * 1 + Math.random() * height * 0.3;

  const radiusX = particleRadius * ellipseRatio;
  const radiusZ = particleRadius;

  for (let j = 0; j <= segments; j++) {
    const t = j / segments;
    const angle = startAngle + angleSpan * t;
    const x = Math.cos(angle) * radiusX;
    const z = Math.sin(angle) * radiusZ;
    linePositions.push(x, yPosition, z);
  }

  return {
    geometry: new Geometry(gl, {
      position: { size: 3, data: new Float32Array(linePositions) },
    }),
    userData: {
      baseAngle: startAngle,
      angleSpan,
      baseY: yPosition,
      speed: 0.5 + Math.random() * 1,
      radiusX,
      radiusZ,
    },
  };
}

let gsapRegistered = false;
function ensureGsapRegistered() {
  if (gsapRegistered) return;
  gsap.registerPlugin(ScrollTrigger, CustomEase);
  CustomEase.create("cinematicSilk", "0.45, 0.05, 0.55, 0.95");
  CustomEase.create("cinematicSmooth", "0.25, 0.1, 0.25, 1");
  CustomEase.create("cinematicFlow", "0.33, 0, 0.2, 1");
  CustomEase.create("cinematicLinear", "0.4, 0, 0.6, 1");
  gsapRegistered = true;
}

export interface CinematicCarouselProps {
  images?: string[];
  scrollLength?: string;
  /** ScrollTrigger start for the camera/rotation timeline */
  scrollStart?: string;
  darkness?: number;
  backgroundColor?: string;
  rotationSpeed?: number;
  /**
   * Horizontal stretch factor relative to depth.
   * Default is 1.5 (widened cylinder profile, elliptical from top angle).
   */
  ellipseRatio?: number;
  title?: string;
  subtitle?: string;
  badge?: string;
  className?: string;
  /** When true, renders as an absolute-fill layer without its own scroll container or text overlay */
  embedded?: boolean;
  /** Optional Framer MotionValue (0..1) to drive the GSAP timeline directly */
  externalProgress?: MotionValue<number>;

  // Individual image props for Framer backward compatibility
  image1?: string;
  image2?: string;
  image3?: string;
  image4?: string;
  image5?: string;
  image6?: string;
  image7?: string;
  image8?: string;
  image9?: string;
  image10?: string;
  image11?: string;
  image12?: string;
}

export function SushCinematicCarousel({
  images: userImages,
  scrollLength = "400vh",
  scrollStart = "top top",
  darkness = 0.25,
  backgroundColor = "#030101",
  rotationSpeed = 19.79,
  ellipseRatio,
  title = "A Glimpse into Our Universe",
  subtitle = "Scroll through the moments, projects, and creative breakthroughs.",
  badge = "SCEE CINEMATIC REEL",
  className = "",
  embedded = false,
  externalProgress,
  image1,
  image2,
  image3,
  image4,
  image5,
  image6,
  image7,
  image8,
  image9,
  image10,
  image11,
  image12,
}: CinematicCarouselProps) {
  // Resolve image list: prioritize array prop, then individual image props, then defaults
  const individualImages = [
    image1,
    image2,
    image3,
    image4,
    image5,
    image6,
    image7,
    image8,
    image9,
    image10,
    image11,
    image12,
  ].filter(Boolean) as string[];

  const [jsonImages, setJsonImages] = useState<string[]>([]);
  const hasExplicitImages =
    (userImages !== undefined && userImages.length > 0) || individualImages.length > 0;

  useEffect(() => {
    if (hasExplicitImages) return;
    let isMounted = true;
    fetch("/data/event-pictures.json")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: unknown) => {
        if (!isMounted || !Array.isArray(data)) return;
        const validUrls = data.filter((item): item is string => typeof item === "string" && item.length > 0);
        if (validUrls.length > 0) {
          setJsonImages(validUrls);
        }
      })
      .catch((err) => {
        console.error("[CinematicCarousel] Failed to load event pictures:", err);
      });
    return () => {
      isMounted = false;
    };
  }, [hasExplicitImages]);

  const images =
    userImages && userImages.length > 0
      ? userImages
      : individualImages.length > 0
      ? individualImages
      : jsonImages;

  const [isLoading, setIsLoading] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const externalProgressRef = useRef<MotionValue<number> | undefined>(externalProgress);
  externalProgressRef.current = externalProgress;

  useIsomorphicLayoutEffect(() => {
    if (!canvasRef.current || !containerRef.current || images.length === 0) return;

    ensureGsapRegistered();

    let isActive = true;
    let animationFrameId: number | undefined;
    let isInView = true;
    let sceneReady = false;

    // Initialize OGL Renderer (cap DPR at 2 for crisp HiDPI rendering)
    // preserveDrawingBuffer keeps the last rendered frame intact when the render-on-demand loop sleeps
    const renderer = new Renderer({
      canvas: canvasRef.current,
      width: window.innerWidth,
      height: window.innerHeight,
      dpr: Math.min(window.devicePixelRatio, 2),
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
    });

    const gl = renderer.gl;
    gl.clearColor(3 / 255, 1 / 255, 1 / 255, 1);
    gl.disable(gl.CULL_FACE);

    // Responsive camera and cylinder sizing
    const getResponsiveDimensions = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const isMobile = width < 768;
      const isTablet = width >= 768 && width < 1024;
      const baseScaleFactor = Math.min(width, height) / 1000;
      const targetRadius = isMobile
        ? Math.max(1.5, baseScaleFactor * 3.5)
        : Math.max(2, baseScaleFactor * 2.8);
      const targetHeight = isMobile ? targetRadius * 0.75 : targetRadius * 0.9;
      const cameraZ = isMobile ? 6 : isTablet ? 7 : 8;
      const fov = isMobile ? 50 : 45;

      return {
        cylinderScale: targetRadius / cylinderConfig.radius,
        targetHeight,
        cameraZ,
        fov,
        isMobile,
        isTablet,
      };
    };

    let dimensions = getResponsiveDimensions();
    const camera = new Camera(gl, {
      fov: dimensions.fov,
      aspect: window.innerWidth / window.innerHeight,
    });
    camera.position.set(0, 0, dimensions.cameraZ);

    const scene = new Transform();

    const resolveEllipseRatio = (isMobile: boolean, isTablet: boolean) => {
      if (ellipseRatio !== undefined) return ellipseRatio;
      if (isMobile) return 1.25;
      if (isTablet) return 1.38;
      return 1.5; // 1.5x horizontal expansion for widescreen elliptical look
    };

    const currentRatio = resolveEllipseRatio(dimensions.isMobile, dimensions.isTablet);

    // Geometry is baked with radiusX = radius * ratio and radiusZ = radius
    // This guarantees the cylinder is elliptical, widened from sides, and ALWAYS perfectly upright with zero matrix shearing
    const activeCylinderConfig = {
      radiusX: cylinderConfig.radius * currentRatio,
      radiusZ: cylinderConfig.radius,
      height: dimensions.targetHeight,
      radialSegments: cylinderConfig.radialSegments,
      heightSegments: cylinderConfig.heightSegments,
    };
    const geometry = createCylinderGeometry(gl, activeCylinderConfig);

    const hardwareLimit = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
    const isMobileDevice = window.innerWidth < 768;
    // Maximize power-of-two atlas width up to GPU limit so each full-width photo retains high pixel density
    const atlasWidth = isMobileDevice ? Math.min(hardwareLimit, 8192) : Math.min(hardwareLimit, 16384);
    const maxAtlasHeight = isMobileDevice ? Math.min(hardwareLimit, 1024) : Math.min(hardwareLimit, 2048);

    // Canvas texture accumulator
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: false, alpha: false });
    const numImages = images.length;
    canvas.width = atlasWidth;
    canvas.height = isMobileDevice ? 512 : 1024;

    let loadedImages = 0;
    const imageElements: HTMLImageElement[] = [];
    const imageTags: HTMLImageElement[] = [];
    let scrollTriggerInstance: ScrollTrigger | null = null;
    let cylinderMesh: Mesh | null = null;
    let textureObj: Texture | null = null;
    let cylinderProgram: Program | null = null;
    const particles: ParticleMesh[] = [];

    // Camera animation state: kept centered at x: 0 throughout the sequence to eliminate perspective tilting
    const cameraAnim = { x: 0, y: 0, z: dimensions.cameraZ };
    const uvAnim = { offset: 0 };
    const lastOffset = { current: 0 };
    const velocity = { current: 0 };
    let radiusMultiplier = 1;

    let lastWidth = window.innerWidth;
    let resizeRafId: number | undefined;
    let refreshTimerId: ReturnType<typeof setTimeout> | undefined;

    const handleResize = () => {
      if (resizeRafId !== undefined) return;
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = undefined;
        if (!isActive) return;
        const currentWidth = window.innerWidth;
        const currentHeight = window.innerHeight;
        const newDimensions = getResponsiveDimensions();
        if (newDimensions.isMobile && currentWidth === lastWidth) {
          return;
        }
        lastWidth = currentWidth;
        dimensions = newDimensions;
        renderer.setSize(currentWidth, currentHeight);
        camera.perspective({
          fov: newDimensions.fov,
          aspect: currentWidth / currentHeight,
        });

        if (cylinderMesh) {
          // Uniform horizontal scale maintains strictly upright geometry without shear
          cylinderMesh.scale.set(
            newDimensions.cylinderScale * radiusMultiplier,
            newDimensions.cylinderScale * 1.15,
            newDimensions.cylinderScale * radiusMultiplier
          );
        }

        particles.forEach((p) => {
          (p.program.uniforms.uScale as { value: number }).value =
            newDimensions.cylinderScale * radiusMultiplier;
        });

        if (
          Math.abs(cameraAnim.z - 8 * radiusMultiplier) < 1e-3 ||
          Math.abs(cameraAnim.z - 7 * radiusMultiplier) < 1e-3 ||
          Math.abs(cameraAnim.z - 6 * radiusMultiplier) < 1e-3
        ) {
          cameraAnim.z = newDimensions.cameraZ * radiusMultiplier;
        }

        resumeIfNeeded();

        if (refreshTimerId) clearTimeout(refreshTimerId);
        refreshTimerId = setTimeout(() => {
          if (isActive && !externalProgressRef.current) {
            ScrollTrigger.refresh();
          }
        }, 150);
      });
    };

    window.addEventListener("resize", handleResize);

    let lastRenderedProgress = -1;
    let lastCameraY = cameraAnim.y;
    let lastCameraZ = cameraAnim.z;

    const animate = () => {
      animationFrameId = undefined;
      if (!isActive || !isInView) {
        return;
      }

      // Sync GSAP timeline directly in the render loop to prevent rAF phase jitter
      let progressChanged = false;
      if (externalProgressRef.current && timelineRef.current) {
        const targetProgress = Math.max(0, Math.min(1, externalProgressRef.current.get()));
        if (Math.abs(targetProgress - lastRenderedProgress) > 1e-6) {
          lastRenderedProgress = targetProgress;
          timelineRef.current.progress(targetProgress);
          progressChanged = true;
        }
      }

      const cameraMoved =
        Math.abs(cameraAnim.y - lastCameraY) > 1e-4 ||
        Math.abs(cameraAnim.z - lastCameraZ) > 1e-4;
      lastCameraY = cameraAnim.y;
      lastCameraZ = cameraAnim.z;

      // Camera stays centered along X (x: 0), smoothly moving along Y and Z without side-lean
      camera.position.set(cameraAnim.x, cameraAnim.y, cameraAnim.z);
      camera.lookAt([0, 0, 0]);

      // Smoothly track velocity from texture offset progression to prevent particle flicker on pause
      const currentOffsetRad = uvAnim.offset * 2 * Math.PI;
      const rawVelocity = currentOffsetRad - lastOffset.current;
      lastOffset.current = currentOffsetRad;
      velocity.current = velocity.current + (rawVelocity - velocity.current) * 0.2;

      const speed = Math.abs(velocity.current) * 100;
      const isRotating = Math.abs(velocity.current) > 1e-6;
      let anyParticleActive = false;

      particles.forEach((particle) => {
        const particleData = particle.userData;
        if (!particleData) return;

        const targetOpacity = isRotating ? Math.min(speed * 3, 0.95) : 0;
        const uOpacityUniform = particle.program.uniforms.uOpacity as { value: number };
        uOpacityUniform.value =
          uOpacityUniform.value + (targetOpacity - uOpacityUniform.value) * 0.15;

        if (uOpacityUniform.value > 0.005) {
          anyParticleActive = true;
        }

        if (isRotating) {
          const rotationOffset = velocity.current * particleData.speed * 1.5;
          const uAngleUniform = particle.program.uniforms.uAngleOffset as { value: number };
          uAngleUniform.value += rotationOffset;
        }
      });

      renderer.render({ scene, camera });

      // Render-on-demand: only schedule another frame while motion or fade-out is active
      if (progressChanged || cameraMoved || isRotating || anyParticleActive) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };

    const resumeIfNeeded = () => {
      if (isActive && isInView && sceneReady && animationFrameId === undefined) {
        animate();
      }
    };

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isInView = entry.isIntersecting;
        if (isInView) {
          resumeIfNeeded();
        }
      },
      { threshold: 0 }
    );

    intersectionObserver.observe(canvasRef.current);

    // Fallback generator in case an image fails to load
    const createFallbackImage = (idx: number) => {
      const c = document.createElement("canvas");
      c.width = 1024;
      c.height = 1024;
      const fCtx = c.getContext("2d");
      if (fCtx) {
        const grad = fCtx.createLinearGradient(0, 0, 1024, 1024);
        grad.addColorStop(0, "#1f2430");
        grad.addColorStop(1, "#0d1117");
        fCtx.fillStyle = grad;
        fCtx.fillRect(0, 0, 1024, 1024);
        fCtx.fillStyle = "#ffffff";
        fCtx.font = "bold 44px sans-serif";
        fCtx.textAlign = "center";
        fCtx.textBaseline = "middle";
        fCtx.fillText(`Moment ${idx + 1}`, 512, 512);
      }
      const img = new window.Image();
      img.src = c.toDataURL();
      return img;
    };

    const onImageSettled = () => {
      if (!isActive) return;
      loadedImages++;

      if (loadedImages === numImages && ctx) {
        const imageAspects = imageElements.map((imgEl) =>
          imgEl.naturalWidth > 0 && imgEl.naturalHeight > 0
            ? imgEl.naturalWidth / imgEl.naturalHeight
            : 1.5
        );
        const totalAspect = imageAspects.reduce((sum, aspect) => sum + aspect, 0);

        // Pick a power-of-two height that matches the horizontal pixel density (~1:1 texture pixels)
        const idealCanvasHeight = atlasWidth / totalAspect;
        let resolvedHeight = 512;
        while (resolvedHeight < idealCanvasHeight && resolvedHeight * 2 <= maxAtlasHeight) {
          resolvedHeight *= 2;
        }
        canvas.height = Math.min(resolvedHeight, maxAtlasHeight);

        const totalCanvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";

        // Expand cylinder radius so every image fits at its full width without horizontal cropping or stretching
        const { radiusX, radiusZ } = activeCylinderConfig;
        const basePerimeter =
          Math.PI *
          (3 * (radiusX + radiusZ) - Math.sqrt((3 * radiusX + radiusZ) * (radiusX + 3 * radiusZ)));
        const desiredPerimeter = activeCylinderConfig.height * totalAspect;
        radiusMultiplier = Math.max(1, desiredPerimeter / basePerimeter);
        const actualPerimeter = basePerimeter * radiusMultiplier;

        let cumAspect = 0;
        imageElements.forEach((imgEl, i) => {
          const aspect = imageAspects[i];
          const xPos = Math.floor((cumAspect / totalAspect) * totalCanvasWidth);
          cumAspect += aspect;
          const xEnd = Math.floor((cumAspect / totalAspect) * totalCanvasWidth);
          const drawWidthActual = xEnd - xPos;
          const panelAspectRatio =
            (actualPerimeter * (aspect / totalAspect)) / activeCylinderConfig.height;
          drawImageCover(ctx, imgEl, xPos, 0, drawWidthActual, canvasHeight, panelAspectRatio);
        });

        textureObj = new Texture(gl, {
          wrapS: gl.CLAMP_TO_EDGE,
          wrapT: gl.CLAMP_TO_EDGE,
          minFilter: gl.LINEAR_MIPMAP_LINEAR,
          magFilter: gl.LINEAR,
          generateMipmaps: true,
          anisotropy: Math.min(8, renderer.parameters.maxAnisotropy || 1),
        });
        textureObj.image = canvas;
        textureObj.needsUpdate = true;

        cylinderProgram = new Program(gl, {
          vertex: cylinderVertex,
          fragment: cylinderFragment,
          uniforms: {
            tMap: { value: textureObj },
            uDarkness: { value: darkness },
            uUvOffset: { value: 0 },
          },
          cullFace: null,
        });

        // The cylinder mesh is mounted directly to scene with zero rotation and expanded X/Z radius
        cylinderMesh = new Mesh(gl, { geometry, program: cylinderProgram });
        cylinderMesh.setParent(scene);
        cylinderMesh.rotation.set(0, 0, 0);
        cylinderMesh.scale.set(
          dimensions.cylinderScale * radiusMultiplier,
          dimensions.cylinderScale * 1.15,
          dimensions.cylinderScale * radiusMultiplier
        );

        cameraAnim.z = dimensions.cameraZ * radiusMultiplier;
        camera.position.set(cameraAnim.x, cameraAnim.y, cameraAnim.z);

        setIsLoading(false);

        // GSAP timeline driving the camera choreography and UV rotation
        const tl = externalProgress
          ? gsap.timeline({ paused: true })
          : gsap.timeline({
              scrollTrigger: {
                trigger: containerRef.current,
                start: scrollStart,
                end: "bottom bottom",
                scrub: 1,
                onUpdate: (self) => {
                  if (overlayRef.current) {
                    const progress = self.progress;
                    const opacity = Math.max(0, 1 - progress * 4);
                    overlayRef.current.style.opacity = `${opacity}`;
                  }
                  resumeIfNeeded();
                },
              },
            });

        timelineRef.current = tl;
        scrollTriggerInstance = tl.scrollTrigger || null;

        // Camera path: strictly centered along X (x: 0) so the cylinder NEVER tilts to either side
        tl.to(cameraAnim, {
          x: 0,
          y: 0,
          z: dimensions.cameraZ * radiusMultiplier,
          duration: 1,
          ease: "cinematicSilk",
        })
          .to(cameraAnim, {
            x: 0,
            y: 5.0 * radiusMultiplier,
            z: 4.8 * radiusMultiplier,
            duration: 1.5,
            ease: "cinematicFlow",
          }) // Top angle shows symmetrical ellipse
          .to(cameraAnim, {
            x: 0,
            y: 1.6 * radiusMultiplier,
            z: 2.2 * radiusMultiplier,
            duration: 2,
            ease: "cinematicLinear",
          }) // Descending smoothly into cylinder
          .to(cameraAnim, {
            x: 0,
            y: 0,
            z: 0.8 * radiusMultiplier,
            duration: 2.5,
            ease: "power1.inOut",
          }) // Inside the cylinder
          .to(cameraAnim, {
            x: 0,
            y: 0,
            z: dimensions.cameraZ * radiusMultiplier,
            duration: 1.5,
            ease: "cinematicSmooth",
          }); // Returns to front eye-level view

        // Smooth UV offset drives the carousel rotation around the elliptical perimeter
        const totalRevolutions = rotationSpeed / (2 * Math.PI);
        tl.to(
          uvAnim,
          {
            offset: totalRevolutions,
            duration: 8.5,
            ease: "none",
            onUpdate: () => {
              if (cylinderProgram?.uniforms?.uUvOffset) {
                (cylinderProgram.uniforms.uUvOffset as { value: number }).value = uvAnim.offset;
              }
            },
          },
          0
        );

        // Particle ribbons attached directly to scene along the elliptical perimeter
        for (let i = 0; i < particleConfig.numParticles; i++) {
          const { geometry: lineGeometry, userData } = createParticleGeometry(
            gl,
            particleConfig,
            i,
            activeCylinderConfig.height,
            currentRatio
          );
          const lineProgram = new Program(gl, {
            vertex: particleVertex,
            fragment: particleFragment,
            uniforms: {
              uColor: { value: [1, 1, 1] },
              uOpacity: { value: 0 },
              uAngleOffset: { value: 0 },
              uEllipseRatio: { value: currentRatio },
              uScale: { value: dimensions.cylinderScale * radiusMultiplier },
            },
            transparent: true,
            depthTest: true,
          });
          const particle: ParticleMesh = new Mesh(gl, {
            geometry: lineGeometry,
            program: lineProgram,
            mode: gl.LINE_STRIP,
          });
          particle.userData = userData;
          particle.setParent(scene);
          particles.push(particle);
        }

        sceneReady = true;

        if (isActive && isInView) {
          animate();
        }
      }
    };

    images.forEach((imageSrc, index) => {
      const img = new window.Image();
      imageTags[index] = img;
      img.crossOrigin = "anonymous";
      img.onload = () => {
        if (!isActive) return;
        imageElements[index] = img;
        onImageSettled();
      };
      img.onerror = () => {
        if (!isActive) return;
        console.warn(`[CinematicCarousel] Fallback generated for image ${index}:`, imageSrc);
        imageElements[index] = createFallbackImage(index);
        onImageSettled();
      };
      img.src = imageSrc;
    });

    const unsubscribeExternalProgress = externalProgress?.on("change", () => {
      resumeIfNeeded();
    });

    return () => {
      isActive = false;
      unsubscribeExternalProgress?.();
      if (resizeRafId !== undefined) {
        cancelAnimationFrame(resizeRafId);
      }
      if (refreshTimerId) {
        clearTimeout(refreshTimerId);
      }
      if (animationFrameId !== undefined) {
        cancelAnimationFrame(animationFrameId);
      }
      intersectionObserver.disconnect();
      imageTags.forEach((img) => {
        img.onload = null;
        img.onerror = null;
        img.src = "";
      });
      window.removeEventListener("resize", handleResize);
      if (scrollTriggerInstance) {
        scrollTriggerInstance.kill();
      }
      timelineRef.current = null;
      geometry.remove();
      particles.forEach((p) => p.geometry.remove());
    };
  }, [darkness, rotationSpeed, ellipseRatio, scrollStart, Boolean(externalProgress), JSON.stringify(images)]);

  if (embedded) {
    return (
      <div
        ref={containerRef}
        className={`relative size-full overflow-hidden ${className}`}
        style={{ backgroundColor }}
      >
        {isLoading && (
          <div
            className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-3"
            style={{ backgroundColor }}
          >
            <div className="h-9 w-9 animate-spin rounded-full border-2 border-white/20 border-t-white" />
            <span className="text-[13px] tracking-widest uppercase font-mono text-white/50">
              Loading 3D Experience...
            </span>
          </div>
        )}
        <canvas
          ref={canvasRef}
          className="w-full h-full block pointer-events-none select-none"
        />
      </div>
    );
  }

  return (
    <section
      ref={containerRef}
      className={`relative w-full ${className}`}
      style={{
        height: scrollLength,
        backgroundColor,
      }}
      id="cinematic-carousel"
    >
      {/* Sticky viewport container holds the canvas in view during the scroll duration */}
      <div className="sticky top-0 left-0 w-full h-[100svh] overflow-hidden flex items-center justify-center">
        {/* Loading Spinner */}
        {isLoading && (
          <div
            className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-3"
            style={{ backgroundColor }}
          >
            <div className="h-9 w-9 animate-spin rounded-full border-2 border-white/20 border-t-white" />
            <span className="text-[13px] tracking-widest uppercase font-mono text-white/50">
              Loading 3D Experience...
            </span>
          </div>
        )}

        {/* WebGL Canvas */}
        <canvas
          ref={canvasRef}
          className="w-full h-full block pointer-events-none select-none"
        />

        {/* Ambient Titles and Scroll Indicator Overlay */}
        <div
          ref={overlayRef}
          className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-8 sm:p-12 md:p-16 transition-opacity duration-300"
        >
          {/* Top Header Badge */}
          <div className="flex flex-col items-start gap-3">
            {badge && (
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 text-[11px] sm:text-[12px] font-mono uppercase tracking-[0.2em] text-white/80 backdrop-blur-md">
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {badge}
              </span>
            )}
            {title && (
              <h2 className="text-[clamp(28px,4vw,56px)] font-normal tracking-[-0.035em] text-white max-w-xl leading-[1.05]">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-[14px] sm:text-[16px] text-white/60 max-w-md leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>

        </div>
      </div>
    </section>
  );
}

export default SushCinematicCarousel;
export { SushCinematicCarousel as CinematicCarousel };
