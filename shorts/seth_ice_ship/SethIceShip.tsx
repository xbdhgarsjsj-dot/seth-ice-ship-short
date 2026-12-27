// Remotion composition for seth_ice_ship: 58.80 s (1764 f @ 30 fps, 1080x1920),
// full custom 3D textured characters inside 7 richly textured 3D sets + Hinglish word-by-word captions.
import React, { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { buildChar3D, disposeChar3D } from "./char3d";
import { buildBelchaShovel } from "./props_seth";
import { mountSethWorld } from "./world";
import { activeCast3D } from "./acting";
import { animAt, camLocal, CAPTION_CARDS, FRAMES, HEIGHT, PLACE_X, shotAt, WIDTH } from "./layout";

export type SethIceShipProps = {
  /** false = no captions (required for checkers/flaw_scan.py!) */
  captions?: boolean;
};

const FONT_CSS = `
@font-face {
  font-family: 'MontserratShort';
  src: url('${staticFile("fonts/Montserrat-ExtraBold.ttf")}') format('truetype');
  font-weight: 100 900;
  font-style: normal;
  font-display: block;
}
`;

const Inner: React.FC = () => {
  const F = Math.floor(useCurrentFrame());
  const { camera, scene, gl, advance, invalidate } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const W = useMemo(() => mountSethWorld(scene, gl), [scene, gl]);
  const belcha = useMemo(() => buildBelchaShovel(), []);

  useEffect(() => {
    belcha.visible = false;
    W.chars.add(belcha);
    return () => {
      W.chars.remove(belcha);
    };
  }, [W, belcha]);

  const [handle] = useState(() => delayRender("seth_ice_ship skies, textures and font"));
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    (async () => {
      try {
        await Promise.all([
          W.load(),
          document.fonts ? document.fonts.ready : Promise.resolve(),
        ]);
      } catch (e) {
        console.error(e);
      }
      setLoaded(true);
    })();
  }, [W]);

  useEffect(() => {
    if (!loaded) return;
    advance(performance.now());
    requestAnimationFrame(() => {
      advance(performance.now());
      continueRender(handle);
    });
  }, [loaded, handle, advance]);

  const sh = shotAt(F);
  const offX = PLACE_X[sh.place];
  const s = camLocal(F);
  const cp = new THREE.Vector3(s.pos[0] + offX, s.pos[1], s.pos[2]);
  const tp = new THREE.Vector3(s.target[0] + offX, s.target[1], s.target[2]);
  const fwd = tp.clone().sub(cp).normalize();
  const up = new THREE.Vector3(0, 1, 0).applyAxisAngle(fwd, THREE.MathUtils.degToRad(s.roll));

  cam.position.copy(cp);
  cam.up.copy(up);
  cam.lookAt(tp);
  cam.fov = s.fov;
  cam.near = 0.05;
  cam.far = 2500;
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();

  W.update(sh.mood, sh.place, cam, animAt(F));

  useLayoutEffect(() => {
    const cast = activeCast3D(F);
    let showBelcha = false;
    let showChai = false;

    const built = cast.map((c) => {
      const res = buildChar3D(c.pose, c.style);
      if (c.attachProp === "belcha") {
        showBelcha = true;
        belcha.visible = true;
        belcha.position.set(res.joints.handR.x, res.joints.handR.y - 0.04, res.joints.handR.z + 0.04);
        belcha.rotation.set(-0.56, c.pose.turn - 0.15, 0.36);
      } else if (c.attachProp === "chaiCup") {
        showChai = true;
        W.sets.chaiSplashPos.visible = true;
        W.sets.chaiSplashPos.position.set(
          res.joints.handR.x - PLACE_X.calcutta_ghat,
          res.joints.handR.y + 0.02,
          res.joints.handR.z + 0.04,
        );
      }
      return res.group;
    });

    if (!showBelcha) belcha.visible = false;
    if (!showChai) W.sets.chaiSplashPos.visible = false;

    built.forEach((g) => W.chars.add(g));
    invalidate();
    return () => {
      built.forEach((g) => {
        W.chars.remove(g);
        disposeChar3D(g);
      });
    };
  });

  return null;
};

/** Hard-cut white bold word-by-word Hinglish captions centred at y = 1344 (70% height), black outline. */
const Captions: React.FC = () => {
  const F = Math.floor(useCurrentFrame());
  let active = CAPTION_CARDS[0];
  let found = false;
  for (let i = 0; i < CAPTION_CARDS.length; i++) {
    const c = CAPTION_CARDS[i];
    const nextA = i + 1 < CAPTION_CARDS.length ? CAPTION_CARDS[i + 1].a : FRAMES;
    if (F >= c.a && F < nextA) {
      active = c;
      found = true;
      break;
    }
  }
  if (!found && F > FRAMES - 8) return null;
  if (!found) active = CAPTION_CARDS[0];

  return (
    <div
      style={{
        position: "absolute",
        top: 1344,
        left: 0,
        width: WIDTH,
        transform: "translateY(-50%)",
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
      }}
    >
      <div
        style={{
          fontFamily: "'MontserratShort', 'Arial Black', Arial, sans-serif",
          fontSize: 88,
          fontWeight: 800,
          color: "#ffffff",
          WebkitTextStroke: "12px #1a1010",
          paintOrder: "stroke fill",
          lineHeight: 1.05,
          letterSpacing: "0.01em",
          textAlign: "center",
          maxWidth: 940,
        }}
      >
        {active.text}
      </div>
    </div>
  );
};

export const SethIceShip: React.FC<SethIceShipProps> = ({ captions = true }) => (
  <AbsoluteFill style={{ backgroundColor: "#bfe0f8" }}>
    <style>{FONT_CSS}</style>
    <ThreeCanvas
      width={WIDTH}
      height={HEIGHT}
      shadows
      gl={{ antialias: true, stencil: false, powerPreference: "high-performance" }}
      camera={{ fov: 87.7, near: 0.05, far: 2500 }}
    >
      <Inner />
    </ThreeCanvas>
    <AbsoluteFill
      style={{
        background: "radial-gradient(ellipse 80% 70% at 50% 48%, rgba(0,0,0,0) 64%, rgba(20,16,12,0.22) 100%)",
        pointerEvents: "none",
      }}
    />
    {captions && <Captions />}
  </AbsoluteFill>
);
