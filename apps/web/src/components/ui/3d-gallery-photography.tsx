"use client";

import type React from "react";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useTexture } from "@react-three/drei";
import * as THREE from "three";

export type ImageItem = string | { src: string; alt?: string };

interface FadeSettings {
  fadeIn: { start: number; end: number };
  fadeOut: { start: number; end: number };
}

interface BlurSettings {
  blurIn: { start: number; end: number };
  blurOut: { start: number; end: number };
  maxBlur: number;
}

export interface InfiniteGalleryProps {
  images: ImageItem[];
  speed?: number;
  zSpacing?: number;
  visibleCount?: number;
  absorptionProgress?: number;
  paused?: boolean;
  falloff?: { near: number; far: number };
  fadeSettings?: FadeSettings;
  blurSettings?: BlurSettings;
  className?: string;
  style?: React.CSSProperties;
}

interface PlaneData {
  index: number;
  imageIndex: number;
  x: number;
  y: number;
  fromX: number;
  fromY: number;
  targetX: number;
  targetY: number;
  moveStarted: number;
  moveDuration: number;
  nextSwap: number;
  swapStarted: number | null;
  swapped: boolean;
}

function createClothMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: {
      map: { value: null },
      opacity: { value: 1 },
      blurAmount: { value: 0 },
      scrollForce: { value: 0 },
      time: { value: 0 },
      isHovered: { value: 0 },
      cornerRadius: { value: 0.045 },
    },
    vertexShader: `
      uniform float scrollForce;
      uniform float time;
      uniform float isHovered;
      varying vec2 vUv;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float curveIntensity = scrollForce * 0.3;
        float distanceFromCenter = length(pos.xy);
        float curve = distanceFromCenter * distanceFromCenter * curveIntensity;
        float ripple1 = sin(pos.x * 2.0 + scrollForce * 3.0) * 0.02;
        float ripple2 = sin(pos.y * 2.5 + scrollForce * 2.0) * 0.015;
        float clothEffect = (ripple1 + ripple2) * abs(curveIntensity) * 2.0;
        float flagWave = 0.0;

        if (isHovered > 0.001) {
          float dampening = smoothstep(-0.5, 0.5, pos.x);
          flagWave =
            (sin(pos.x * 3.0 + time * 3.2) * 0.022 +
              sin(pos.x * 5.0 + time * 4.8) * 0.008) *
            dampening *
            isHovered;
        }

        pos.z -= curve + clothEffect + flagWave;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D map;
      uniform float opacity;
      uniform float blurAmount;
      uniform float scrollForce;
      uniform float cornerRadius;
      varying vec2 vUv;

      void main() {
        vec4 color = texture2D(map, vUv);

        if (blurAmount > 0.0) {
          vec2 texelSize = 1.0 / vec2(textureSize(map, 0));
          vec4 blurred = vec4(0.0);
          float total = 0.0;

          for (float x = -2.0; x <= 2.0; x += 1.0) {
            for (float y = -2.0; y <= 2.0; y += 1.0) {
              vec2 offset = vec2(x, y) * texelSize * blurAmount;
              float weight = 1.0 / (1.0 + length(vec2(x, y)));
              blurred += texture2D(map, vUv + offset) * weight;
              total += weight;
            }
          }
          color = blurred / total;
        }

        color.rgb += vec3(abs(scrollForce) * 0.005);
        vec2 roundedPosition =
          abs(vUv - 0.5) - vec2(0.5 - cornerRadius);
        float roundedDistance =
          length(max(roundedPosition, 0.0)) +
          min(max(roundedPosition.x, roundedPosition.y), 0.0) -
          cornerRadius;
        float roundedMask =
          1.0 - smoothstep(-0.004, 0.004, roundedDistance);

        gl_FragColor = vec4(
          color.rgb,
          color.a * opacity * roundedMask
        );
      }
    `,
  });
}

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function isInTitleArea(
  x: number,
  y: number,
  horizontalLimit: number,
  verticalLimit: number
) {
  return (
    Math.abs(x) < horizontalLimit * 0.34 &&
    Math.abs(y) < verticalLimit * 0.24
  );
}

function getScatteredPosition(
  index: number,
  count: number,
  horizontalLimit: number,
  verticalLimit: number
) {
  const columns = Math.ceil(Math.sqrt(count * 1.2));
  const rows = Math.ceil(count / columns);
  const row = Math.floor(index / columns);
  const itemsInRow = Math.min(columns, count - row * columns);
  const column = (index % columns) + (columns - itemsInRow) / 2;
  const cellWidth = (horizontalLimit * 2) / columns;
  const cellHeight = (verticalLimit * 2) / rows;

  const position = {
    x:
      -horizontalLimit +
      cellWidth * (column + 0.5) +
      randomBetween(-cellWidth * 0.28, cellWidth * 0.28),
    y:
      verticalLimit -
      cellHeight * (row + 0.5) +
      randomBetween(-cellHeight * 0.28, cellHeight * 0.28),
  };

  if (isInTitleArea(position.x, position.y, horizontalLimit, verticalLimit)) {
    position.x =
      Math.sign(position.x || (index % 2 === 0 ? -1 : 1)) *
      horizontalLimit *
      randomBetween(0.4, 0.62);
  }

  return position;
}

function pathCrossesTitle(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  horizontalLimit: number,
  verticalLimit: number
) {
  for (let step = 0; step <= 20; step += 1) {
    const progress = step / 20;
    if (
      isInTitleArea(
        THREE.MathUtils.lerp(fromX, toX, progress),
        THREE.MathUtils.lerp(fromY, toY, progress),
        horizontalLimit,
        verticalLimit
      )
    ) {
      return true;
    }
  }
  return false;
}

function getOutsideTitlePosition(
  horizontalLimit: number,
  verticalLimit: number
) {
  let position = { x: 0, y: 0 };
  do {
    position = {
      x: randomBetween(-horizontalLimit, horizontalLimit),
      y: randomBetween(-verticalLimit, verticalLimit),
    };
  } while (
    isInTitleArea(position.x, position.y, horizontalLimit, verticalLimit)
  );
  return position;
}

function getNextPosition(
  horizontalLimit: number,
  verticalLimit: number,
  fromX: number,
  fromY: number
) {
  // Only a small minority of paths deliberately enter the title area.
  if (Math.random() < 0.03) {
    return {
      x: randomBetween(-horizontalLimit * 0.28, horizontalLimit * 0.28),
      y: randomBetween(-verticalLimit * 0.2, verticalLimit * 0.2),
    };
  }

  for (let attempt = 0; attempt < 30; attempt += 1) {
    const candidate = getOutsideTitlePosition(horizontalLimit, verticalLimit);
    if (
      !pathCrossesTitle(
        fromX,
        fromY,
        candidate.x,
        candidate.y,
        horizontalLimit,
        verticalLimit
      )
    ) {
      return candidate;
    }
  }

  return {
    x:
      Math.sign(fromX || 1) *
      randomBetween(horizontalLimit * 0.45, horizontalLimit),
    y: randomBetween(-verticalLimit, verticalLimit),
  };
}

function GalleryScene({
  images,
  speed = 1,
  visibleCount = 10,
  absorptionProgress = 0,
}: Omit<InfiniteGalleryProps, "className" | "style">) {
  const { gl, viewport } = useThree();
  const normalizedImages = useMemo(
    () =>
      images.map((image) =>
        typeof image === "string" ? { src: image, alt: "" } : image
      ),
    [images]
  );
  const textures = useTexture(normalizedImages.map((image) => image.src));
  const materials = useMemo(
    () => Array.from({ length: visibleCount }, createClothMaterial),
    [visibleCount]
  );
  const meshes = useRef<Array<THREE.Mesh | null>>([]);
  const hoveredIndexRef = useRef<number | null>(null);
  const targetScaleRef = useRef(new THREE.Vector3(1, 1, 1));
  const horizontalLimit = Math.max(viewport.width / 2 - 0.48, 0.5);
  const verticalLimit = Math.max(viewport.height / 2 - 0.42, 0.5);

  const planesData = useRef<PlaneData[]>(
    Array.from({ length: visibleCount }, (_, index) => {
      const start = getScatteredPosition(
        index,
        visibleCount,
        horizontalLimit,
        verticalLimit
      );
      const target = getNextPosition(
        horizontalLimit,
        verticalLimit,
        start.x,
        start.y
      );
      return {
        index,
        imageIndex: index % normalizedImages.length,
        x: start.x,
        y: start.y,
        fromX: start.x,
        fromY: start.y,
        targetX: target.x,
        targetY: target.y,
        moveStarted: 0,
        moveDuration: randomBetween(5, 9) / Math.max(speed, 0.1),
        nextSwap: 5 + index * 1.15 + Math.random() * 3,
        swapStarted: null,
        swapped: false,
      };
    })
  );

  useEffect(() => {
    planesData.current = Array.from({ length: visibleCount }, (_, index) => {
      const start = getScatteredPosition(
        index,
        visibleCount,
        horizontalLimit,
        verticalLimit
      );
      const target = getNextPosition(
        horizontalLimit,
        verticalLimit,
        start.x,
        start.y
      );
      return {
        index,
        imageIndex: index % normalizedImages.length,
        x: start.x,
        y: start.y,
        fromX: start.x,
        fromY: start.y,
        targetX: target.x,
        targetY: target.y,
        moveStarted: 0,
        moveDuration: randomBetween(5, 9) / Math.max(speed, 0.1),
        nextSwap: 5 + index * 1.15 + Math.random() * 3,
        swapStarted: null,
        swapped: false,
      };
    });
  }, [
    horizontalLimit,
    normalizedImages.length,
    speed,
    verticalLimit,
    visibleCount,
  ]);

  useEffect(
    () => () => {
      materials.forEach((material) => material.dispose());
    },
    [materials]
  );

  useFrame((state, delta) => {
    const elapsed = state.clock.getElapsedTime();
    const safeDelta = Math.min(delta, 0.1);
    const hoverDamp = 1 - Math.exp(-10 * safeDelta);
    const motionDamp = 1 - Math.exp(-6 * safeDelta);

    planesData.current.forEach((plane, index) => {
      const material = materials[index];
      const mesh = meshes.current[index];
      if (!material || !mesh) return;
      const absorptionStart = index / visibleCount;
      const absorptionDuration = 1 / visibleCount;
      const imageAbsorption = THREE.MathUtils.clamp(
        (absorptionProgress - absorptionStart) / absorptionDuration,
        0,
        1
      );
      const absorptionStarted = imageAbsorption > 0.001;
      const hovered = hoveredIndexRef.current === index && !absorptionStarted;

      const prevHover = material.uniforms.isHovered.value as number;
      const hoverProgress = THREE.MathUtils.lerp(
        prevHover,
        hovered ? 1 : 0,
        hoverDamp
      );
      material.uniforms.isHovered.value =
        hoverProgress < 0.001 ? 0 : hoverProgress > 0.999 ? 1 : hoverProgress;

      if (hovered) {
        plane.moveStarted += delta;
        plane.nextSwap += delta;
        if (plane.swapStarted !== null) plane.swapStarted += delta;
      } else if (absorptionStarted) {
        plane.nextSwap += delta;
        if (plane.swapStarted !== null) plane.swapStarted += delta;
      }

      const moveProgress = THREE.MathUtils.clamp(
        (elapsed - plane.moveStarted) / plane.moveDuration,
        0,
        1
      );
      const easedMove = THREE.MathUtils.smoothstep(moveProgress, 0, 1);
      if (!hovered) {
        plane.x = THREE.MathUtils.lerp(plane.fromX, plane.targetX, easedMove);
        plane.y = THREE.MathUtils.lerp(plane.fromY, plane.targetY, easedMove);
      }

      if (!hovered && moveProgress >= 1) {
        plane.fromX = plane.x;
        plane.fromY = plane.y;
        const target = getNextPosition(
          horizontalLimit,
          verticalLimit,
          plane.x,
          plane.y
        );
        plane.targetX = target.x;
        plane.targetY = target.y;
        plane.moveStarted = elapsed;
        plane.moveDuration = randomBetween(5, 9) / Math.max(speed, 0.1);
      }

      const texture = textures[plane.imageIndex];
      if (!texture) return;

      let opacity = 1;
      if (
        !hovered &&
        !absorptionStarted &&
        elapsed >= plane.nextSwap &&
        plane.swapStarted === null
      ) {
        plane.swapStarted = elapsed;
        plane.swapped = false;
      }
      if (plane.swapStarted !== null) {
        const swapProgress = (elapsed - plane.swapStarted) / 1.4;
        opacity =
          swapProgress < 0.5
            ? 1 - swapProgress * 2
            : Math.min((swapProgress - 0.5) * 2, 1);

        if (swapProgress >= 0.5 && !plane.swapped) {
          const usedImages = new Set(
            planesData.current
              .filter((_, planeIndex) => planeIndex !== index)
              .map((item) => item.imageIndex)
          );
          const availableImages = textures
            .map((_, textureIndex) => textureIndex)
            .filter(
              (textureIndex) =>
                textureIndex !== plane.imageIndex &&
                !usedImages.has(textureIndex)
            );
          if (availableImages.length > 0) {
            plane.imageIndex =
              availableImages[
                Math.floor(Math.random() * availableImages.length)
              ];
          }

          const spawn = getOutsideTitlePosition(
            horizontalLimit,
            verticalLimit
          );
          const target = getNextPosition(
            horizontalLimit,
            verticalLimit,
            spawn.x,
            spawn.y
          );
          plane.x = spawn.x;
          plane.y = spawn.y;
          plane.fromX = spawn.x;
          plane.fromY = spawn.y;
          plane.targetX = target.x;
          plane.targetY = target.y;
          plane.moveStarted = elapsed;
          plane.moveDuration = randomBetween(5, 9) / Math.max(speed, 0.1);
          plane.swapped = true;
        }
        if (swapProgress >= 1) {
          plane.swapStarted = null;
          plane.nextSwap = elapsed + randomBetween(9, 15);
          plane.swapped = false;
        }
      }

      const activeTexture = textures[plane.imageIndex];
      if (!activeTexture) return;
      const image = activeTexture.image as
        | { width?: number; height?: number }
        | undefined;
      const aspect =
        image?.width && image?.height ? image.width / image.height : 1;
      const cardHeight = viewport.width < 6 ? 0.62 : 0.82;
      const cardWidth = Math.min(cardHeight * aspect, viewport.width * 0.24);
      const hoverScale = 1 + hoverProgress * 0.08;
      const easedAbsorption = THREE.MathUtils.smootherstep(
        imageAbsorption,
        0,
        1
      );
      const absorptionTargetX = ((index % 5) - 2) * 0.3;
      const absorptionTargetY = (Math.floor(index / 5) - 0.5) * 0.24;
      const displayX = THREE.MathUtils.lerp(
        plane.x,
        absorptionTargetX,
        easedAbsorption
      );
      const displayY = THREE.MathUtils.lerp(
        plane.y,
        absorptionTargetY,
        easedAbsorption
      );
      const absorptionOpacity =
        1 - THREE.MathUtils.smoothstep(imageAbsorption, 0.68, 1);
      const absorptionScale = 1 - easedAbsorption * 0.38;
      const horizontalPosition = THREE.MathUtils.clamp(
        displayX / horizontalLimit,
        -1,
        1
      );
      const tiltVariation = 0.78 + (index % 4) * 0.07;
      const inwardTilt =
        -horizontalPosition * THREE.MathUtils.degToRad(8) * tiltVariation;
      const rollTilt =
        index % 3 === 0
          ? horizontalPosition *
            THREE.MathUtils.degToRad(index % 2 === 0 ? 2.25 : -2.25)
          : 0;

      const layerSpacing = 0.28;
      const baseZ = (index - (visibleCount - 1) / 2) * layerSpacing;
      const isActiveHover = hoverProgress > 0.02 && !absorptionStarted;
      mesh.renderOrder = isActiveHover ? 100 : index;
      material.depthTest = !isActiveHover;

      mesh.position.set(displayX, displayY, baseZ + hoverProgress * 0.25);
      targetScaleRef.current.set(
        cardWidth * hoverScale * absorptionScale,
        cardHeight * hoverScale * absorptionScale,
        1
      );
      mesh.scale.lerp(targetScaleRef.current, hoverDamp);
      mesh.rotation.y = THREE.MathUtils.lerp(
        mesh.rotation.y,
        inwardTilt * (1 - hoverProgress),
        motionDamp
      );
      mesh.rotation.z = THREE.MathUtils.lerp(
        mesh.rotation.z,
        rollTilt * (1 - hoverProgress),
        motionDamp
      );
      material.uniforms.map.value = activeTexture;
      const baseOpacity = absorptionStarted ? 1 : opacity;
      material.uniforms.opacity.value =
        THREE.MathUtils.lerp(baseOpacity, 1, hoverProgress) * absorptionOpacity;
      material.uniforms.blurAmount.value = 0;
      material.uniforms.time.value = elapsed;
      material.uniforms.scrollForce.value = hoverProgress * 0.22;
    });
  });

  return (
    <>
      {planesData.current.map((plane, index) => (
        <mesh
          key={plane.index}
          ref={(mesh) => {
            meshes.current[index] = mesh;
          }}
          renderOrder={index}
          material={materials[index]}
          onPointerEnter={(event) => {
            event.stopPropagation();
            hoveredIndexRef.current = index;
            gl.domElement.style.cursor = "grab";
          }}
          onPointerLeave={(event) => {
            event.stopPropagation();
            if (hoveredIndexRef.current === index) {
              hoveredIndexRef.current = null;
              gl.domElement.style.cursor = "";
            }
          }}
        >
          <planeGeometry args={[1, 1, 32, 32]} />
        </mesh>
      ))}
    </>
  );
}

function FallbackGallery({ images }: { images: ImageItem[] }) {
  return (
    <div className="flex h-full flex-col items-center justify-center bg-neutral-950 p-4 text-white">
      <p className="mb-4 text-sm text-white/60">
        WebGL is unavailable. Showing image list.
      </p>
      <div className="grid max-h-96 grid-cols-2 gap-4 overflow-y-auto md:grid-cols-3">
        {images.map((image, index) => {
          const normalized =
            typeof image === "string" ? { src: image, alt: "" } : image;
          return (
            <img
              key={`${normalized.src}-${index}`}
              src={normalized.src}
              alt={normalized.alt ?? ""}
              className="h-32 w-full rounded object-cover"
            />
          );
        })}
      </div>
    </div>
  );
}

export default function InfiniteGallery({
  images,
  className = "h-96 w-full",
  style,
  speed,
  zSpacing,
  visibleCount,
  absorptionProgress,
  paused = false,
  falloff,
  fadeSettings = {
    fadeIn: { start: 0.05, end: 0.25 },
    fadeOut: { start: 0.75, end: 0.95 },
  },
  blurSettings = {
    blurIn: { start: 0, end: 0.1 },
    blurOut: { start: 0.75, end: 0.95 },
    maxBlur: 8,
  },
}: InfiniteGalleryProps) {
  const [webglSupported, setWebglSupported] = useState(true);

  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      setWebglSupported(
        Boolean(canvas.getContext("webgl2") || canvas.getContext("webgl"))
      );
    } catch {
      setWebglSupported(false);
    }
  }, []);

  if (!images.length) return null;

  return (
    <div className={className} style={style}>
      {webglSupported ? (
        <Canvas
          frameloop={paused ? "never" : "always"}
          camera={{ position: [0, 0, 8], fov: 45 }}
          gl={{ antialias: true, alpha: true }}
        >
          <Suspense fallback={null}>
            <GalleryScene
              images={images}
              speed={speed}
              zSpacing={zSpacing}
              visibleCount={visibleCount}
              absorptionProgress={absorptionProgress}
              falloff={falloff}
              fadeSettings={fadeSettings}
              blurSettings={blurSettings}
            />
          </Suspense>
        </Canvas>
      ) : (
        <FallbackGallery images={images} />
      )}
    </div>
  );
}
