import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Check, CheckCircle2, Droplets, Sparkles, Volume2 } from 'lucide-react';
import { OutfitItem, WuduSalahStepItem } from '../types/game';
import { applyOutfitToRig, createAblutionStation, createNoorCharacter, NoorRig } from '../game/models';
import { createContactShadowTexture, createPrayerRugTexture } from '../game/textures';
import { soundEngine } from '../audio/soundEngine';

interface WuduPrayerCoachProps {
  wuduSteps: WuduSalahStepItem[];
  salahSteps: WuduSalahStepItem[];
  equippedOutfit?: OutfitItem;
  onStepMastered: () => void;
  onCompleteAll: () => void;
}

export const WuduPrayerCoach: React.FC<WuduPrayerCoachProps> = ({
  wuduSteps,
  salahSteps,
  equippedOutfit,
  onStepMastered,
  onCompleteAll,
}) => {
  const [phase, setPhase] = useState<'wudu' | 'salah'>('wudu');
  const [wuduIdx, setWuduIdx] = useState(0);
  const [salahIdx, setSalahIdx] = useState(0);
  const [doneIds, setDoneIds] = useState<string[]>([]);
  const [autoVoice, setAutoVoice] = useState(true);

  const canvasRef = useRef<HTMLDivElement | null>(null);
  const activePoseRef = useRef<string>(wuduSteps[0].poseId);
  const activePhaseRef = useRef<'wudu' | 'salah'>('wudu');

  const steps = phase === 'wudu' ? wuduSteps : salahSteps;
  const activeIndex = phase === 'wudu' ? wuduIdx : salahIdx;
  const currentItem = steps[activeIndex];

  useEffect(() => {
    activePoseRef.current = currentItem.poseId;
    activePhaseRef.current = phase;
    if (autoVoice) {
      soundEngine.speakArabic(currentItem.voiceText);
    }
  }, [currentItem, phase, autoVoice]);

  // Isolated Three.js 3D Preview for Wudu & Prayer postures
  useEffect(() => {
    const container = canvasRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 520, container.clientHeight || 260);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xedf5f4);
    scene.fog = new THREE.FogExp2(0xedf5f4, 0.045);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      (container.clientWidth || 520) / (container.clientHeight || 260),
      0.1,
      40
    );
    camera.position.set(1.85, 1.95, 3.15);
    camera.lookAt(0, 0.85, 0);

    const hemi = new THREE.HemisphereLight(0xeef9ff, 0xa89279, 0.8);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight(0xfff2da, 1.5);
    keyLight.position.set(3, 5, 4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    // Floor base
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(4.5, 36),
      new THREE.MeshStandardMaterial({ color: 0xf4ece0, roughness: 0.72 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    // Wudu Prop Group (Washbasin + water droplets)
    const wuduGroup = new THREE.Group();
    const { group: basinGroup, waterStream } = createAblutionStation();
    basinGroup.position.set(0, 0, -0.78);
    wuduGroup.add(basinGroup);

    const droplets: THREE.Mesh[] = [];
    const dropMat = new THREE.MeshStandardMaterial({
      color: 0x6cd0f5,
      emissive: 0x3b9ec4,
      emissiveIntensity: 0.35,
      roughness: 0.1,
    });
    const dropGeo = new THREE.SphereGeometry(0.032, 8, 8);
    for (let i = 0; i < 6; i++) {
      const d = new THREE.Mesh(dropGeo, dropMat);
      d.position.set((Math.random() - 0.5) * 0.25, 0.88, -0.72 + (Math.random() - 0.5) * 0.16);
      wuduGroup.add(d);
      droplets.push(d);
    }
    scene.add(wuduGroup);

    // Salah Prop Group (Prayer Rug + Warm Lantern)
    const salahGroup = new THREE.Group();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const rugTex = createPrayerRugTexture(maxAniso);
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(1.35, 2.05),
      new THREE.MeshStandardMaterial({
        map: rugTex,
        roughness: 0.85,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.015, -0.1);
    rug.receiveShadow = true;
    salahGroup.add(rug);

    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe2b14a, roughness: 0.28, metalness: 0.72 });
    const lantern = new THREE.Group();
    lantern.position.set(-0.95, 0, -0.95);
    const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.3, 6), goldMat);
    lBase.position.y = 0.15;
    const lCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.09, 0),
      new THREE.MeshStandardMaterial({ color: 0xffe49e, emissive: 0xffc64d, emissiveIntensity: 1.3 })
    );
    lCore.position.y = 0.32;
    lantern.add(lBase, lCore);
    salahGroup.add(lantern);
    scene.add(salahGroup);

    // Noor 3D Rig
    const shadowTex = createContactShadowTexture();
    const noor: NoorRig = createNoorCharacter(shadowTex);
    if (equippedOutfit) {
      applyOutfitToRig(noor, equippedOutfit);
    }
    noor.backpack.visible = false;
    scene.add(noor.root);

    let disposed = false;
    let frameId = 0;
    const clock = new THREE.Clock();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const isWudu = activePhaseRef.current === 'wudu';
      const pose = activePoseRef.current;

      wuduGroup.visible = isWudu;
      salahGroup.visible = !isWudu;

      // Target posture parameters
      let targetRootZ = isWudu ? -0.12 : 0.28;
      let targetRootYaw = isWudu ? Math.PI : Math.PI;
      let targetBodyY = 0;
      let targetBodyRotX = 0;
      let targetLArmX = 0;
      let targetRArmX = 0;
      let targetLArmZ = -0.08;
      let targetRArmZ = 0.08;
      let targetHeadRotX = 0;
      let targetHeadRotY = 0;
      let targetLegX = 0;

      if (isWudu) {
        waterStream.scale.set(0.9 + Math.sin(t * 10) * 0.14, 1, 0.9 + Math.cos(t * 10) * 0.14);
        droplets.forEach((d, i) => {
          d.position.y = 0.84 + ((t * 1.6 + i * 0.2) % 0.18);
          d.scale.setScalar(1 - ((t * 1.6 + i * 0.2) % 0.18) * 3);
        });

        if (pose === 'wudu-hands') {
          targetLArmX = -0.95 + Math.sin(t * 6) * 0.14;
          targetRArmX = -0.95 - Math.sin(t * 6) * 0.14;
        } else if (pose === 'wudu-face') {
          targetLArmX = -1.75 + Math.sin(t * 5) * 0.15;
          targetRArmX = -1.75 + Math.sin(t * 5) * 0.15;
          targetHeadRotX = 0.18;
        } else if (pose === 'wudu-arms') {
          targetRArmX = -1.15;
          targetLArmX = -0.95 + Math.sin(t * 5) * 0.25;
        } else if (pose === 'wudu-head') {
          targetLArmX = -2.35;
          targetRArmX = -2.35;
          targetHeadRotX = 0.1 + Math.sin(t * 4) * 0.08;
        } else if (pose === 'wudu-feet') {
          targetBodyRotX = 0.35;
          targetLArmX = -0.7;
          targetRArmX = -0.7;
          targetBodyY = -0.08;
        } else if (pose === 'wudu-dua') {
          targetLArmX = -1.35;
          targetRArmX = -1.35;
          targetHeadRotX = -0.15;
        }
      } else {
        // Salah postures facing -Z (towards Mihrab / front)
        if (pose === 'salah-takbir') {
          targetLArmX = -2.35;
          targetRArmX = -2.35;
          targetLArmZ = -0.35;
          targetRArmZ = 0.35;
        } else if (pose === 'salah-qiyam') {
          targetLArmX = -0.92;
          targetRArmX = -0.98;
          targetLArmZ = 0.36;
          targetRArmZ = -0.36;
        } else if (pose === 'salah-ruku') {
          targetBodyRotX = 1.15;
          targetBodyY = -0.14;
          targetLArmX = -0.35;
          targetRArmX = -0.35;
        } else if (pose === 'salah-stand') {
          targetBodyRotX = 0;
          targetBodyY = 0;
        } else if (pose === 'salah-sujud') {
          targetRootZ = 0.18;
          targetBodyY = -0.52;
          targetBodyRotX = 1.48;
          targetLArmX = -1.25;
          targetRArmX = -1.25;
          targetLegX = -1.35;
        } else if (pose === 'salah-sit') {
          targetBodyY = -0.36;
          targetLegX = -1.35;
          targetLArmX = -0.55;
          targetRArmX = -0.55;
          targetHeadRotY = Math.sin(t * 2.2) * 0.65;
        }
      }

      // Smooth exponential damping
      noor.root.position.z = THREE.MathUtils.damp(noor.root.position.z, targetRootZ, 7, dt);
      noor.root.rotation.y = THREE.MathUtils.damp(noor.root.rotation.y, targetRootYaw, 7, dt);
      noor.bodyPivot.position.y = THREE.MathUtils.damp(noor.bodyPivot.position.y, targetBodyY, 7, dt);
      noor.bodyPivot.rotation.x = THREE.MathUtils.damp(noor.bodyPivot.rotation.x, targetBodyRotX, 7, dt);
      noor.leftArm.rotation.x = THREE.MathUtils.damp(noor.leftArm.rotation.x, targetLArmX, 7, dt);
      noor.rightArm.rotation.x = THREE.MathUtils.damp(noor.rightArm.rotation.x, targetRArmX, 7, dt);
      noor.leftArm.rotation.z = THREE.MathUtils.damp(noor.leftArm.rotation.z, targetLArmZ, 7, dt);
      noor.rightArm.rotation.z = THREE.MathUtils.damp(noor.rightArm.rotation.z, targetRArmZ, 7, dt);
      noor.headGroup.rotation.x = THREE.MathUtils.damp(noor.headGroup.rotation.x, targetHeadRotX, 7, dt);
      noor.headGroup.rotation.y = THREE.MathUtils.damp(noor.headGroup.rotation.y, targetHeadRotY, 7, dt);
      noor.leftLeg.rotation.x = THREE.MathUtils.damp(noor.leftLeg.rotation.x, targetLegX, 7, dt);
      noor.rightLeg.rotation.x = THREE.MathUtils.damp(noor.rightLeg.rotation.x, targetLegX, 7, dt);

      // Gentle camera orbit breath
      camera.position.x = 1.8 + Math.sin(t * 0.45) * 0.25;
      camera.lookAt(0, isWudu ? 0.92 : 0.72, -0.15);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const handleResize = () => {
      if (disposed) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 260;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);
    clock.start();
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const totalCount = wuduSteps.length + salahSteps.length;
  const isCurrentDone = doneIds.includes(currentItem.id);

  const handleCompleteCurrentStep = () => {
    if (!isCurrentDone) {
      soundEngine.playSuccess();
      setDoneIds((prev) => [...prev, currentItem.id]);
      onStepMastered();
    } else {
      soundEngine.playTap();
    }

    if (phase === 'wudu') {
      if (wuduIdx < wuduSteps.length - 1) {
        setWuduIdx((i) => i + 1);
      } else {
        setPhase('salah');
        setSalahIdx(0);
      }
    } else {
      if (salahIdx < salahSteps.length - 1) {
        setSalahIdx((i) => i + 1);
      } else {
        onCompleteAll();
      }
    }
  };

  return (
    <div className="space-y-4">
      {/* Mode Switcher Tabs + Voice Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#efe9dc]">
          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              setPhase('wudu');
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              phase === 'wudu' ? 'bg-[#267977] text-white' : 'text-[#43555b] hover:text-[#153e3d]'
            }`}
          >
            أولاً: الوضوء ({wuduSteps.filter((s) => doneIds.includes(s.id)).length}/{wuduSteps.length})
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playTap();
              setPhase('salah');
            }}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              phase === 'salah' ? 'bg-[#267977] text-white' : 'text-[#43555b] hover:text-[#153e3d]'
            }`}
          >
            ثانياً: الصلاة ({salahSteps.filter((s) => doneIds.includes(s.id)).length}/{salahSteps.length})
          </button>
        </div>

        <button
          type="button"
          onClick={() => setAutoVoice((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold border transition-colors cursor-pointer ${
            autoVoice
              ? 'bg-[#e6f2f1] border-[#b7dad6] text-[#185c5b]'
              : 'bg-white border-[#dfd5c1] text-[#5c6d73]'
          }`}
        >
          <Volume2 className="w-3.5 h-3.5" />
          <span>{autoVoice ? 'الإرشاد الصوتي: مفعّل' : 'الإرشاد الصوتي: يدوي'}</span>
        </button>
      </div>

      {/* 3D Interactive Stage Preview */}
      <div className="relative w-full h-56 sm:h-64 rounded-xl overflow-hidden border border-[#d6cfc0] bg-[#edf5f4]">
        <div ref={canvasRef} className="w-full h-full" />
        <div className="absolute top-2.5 right-2.5 rounded-lg bg-[#fcf9f2]/95 border border-[#dfd5c1] px-3 py-1 text-xs font-bold text-[#153e3d]">
          {phase === 'wudu' ? 'محاكاة الوضوء ثلاثية الأبعاد' : 'محاكاة هيئات الصلاة ثلاثية الأبعاد'}
        </div>
        <button
          type="button"
          onClick={() => soundEngine.speakArabic(currentItem.voiceText)}
          className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#267977] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1e615f] transition-colors shadow-sm cursor-pointer"
        >
          <Volume2 className="w-3.5 h-3.5" />
          <span>سماع الإرشاد الصوتي</span>
        </button>
      </div>

      {/* Step Dots / Selector */}
      <div className="flex flex-wrap items-center gap-1.5">
        {steps.map((s, idx) => {
          const isDone = doneIds.includes(s.id);
          const isActive = idx === activeIndex;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                soundEngine.playTap();
                if (phase === 'wudu') setWuduIdx(idx);
                else setSalahIdx(idx);
              }}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums transition-colors cursor-pointer flex items-center gap-1 ${
                isActive
                  ? 'bg-[#d98829] text-white'
                  : isDone
                    ? 'bg-[#e7f5ee] text-[#195a38] border border-[#b7dfc9]'
                    : 'bg-[#efe9dc] text-[#4c5e64]'
              }`}
            >
              {isDone && <CheckCircle2 className="w-3 h-3" />}
              <span>{idx + 1}</span>
            </button>
          );
        })}
      </div>

      {/* Current Step Guidance Card */}
      <div className="rounded-xl bg-[#f5efe2] border border-[#e3d9c6] p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#153e3d] font-display flex items-center gap-2">
            {phase === 'wudu' ? (
              <Droplets className="w-4 h-4 text-[#267977]" />
            ) : (
              <Sparkles className="w-4 h-4 text-[#d98829]" />
            )}
            <span>{currentItem.title}</span>
          </h3>
          <span className="text-xs font-semibold text-[#54666b] tabular-nums">
            أتممتِ {doneIds.length} / {totalCount}
          </span>
        </div>

        <p className="text-sm text-[#2c3d43] leading-relaxed">{currentItem.instruction}</p>

        <div className="rounded-lg bg-white border border-[#e5dcc9] px-3.5 py-2 text-sm font-bold text-[#185c5b] text-center">
          {currentItem.duaText}
        </div>
      </div>

      {/* Action Footer */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <span className="text-xs text-[#54666b]">
          تمنحكِ كل خطوة تفاعلية نجمةً تشجيعية في رصيدكِ
        </span>
        <button
          type="button"
          onClick={handleCompleteCurrentStep}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#267977] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#1e615f] transition-colors cursor-pointer"
        >
          <Check className="w-4 h-4" />
          <span>
            {phase === 'wudu' && wuduIdx === wuduSteps.length - 1
              ? 'الانتقال إلى تعلّم الصلاة'
              : phase === 'salah' && salahIdx === salahSteps.length - 1
                ? 'إتمام الوضوء والصلاة'
                : 'تطبيق الخطوة والتالي'}
          </span>
        </button>
      </div>
    </div>
  );
};
