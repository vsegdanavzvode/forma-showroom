import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { MTLLoader } from "three/addons/loaders/MTLLoader.js";
import { product } from "../data/product";
import Icon from "./Icon";

type ViewerControls = {
  reset: () => void;
  zoom: (factor: number) => void;
  autoRotate: (enabled: boolean) => void;
};

function disposeObject(object: THREE.Object3D) {
  const materials = new Set<THREE.Material>();
  object.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry.dispose();
      const list = Array.isArray(child.material)
        ? child.material
        : [child.material];
      list.forEach((material: THREE.Material) => materials.add(material));
    }
  });
  materials.forEach((material) => material.dispose());
}

export default function ProductViewer({ color }: { color: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<ViewerControls | null>(null);
  const upholsteryRef = useRef<THREE.MeshPhongMaterial[]>([]);
  const colorRef = useRef(color);
  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [error, setError] = useState("");
  const [rotating, setRotating] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    colorRef.current = color;
    upholsteryRef.current.forEach((material) => material.color.set(color));
  }, [color]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer;
    setStatus("loading");
    setRotating(false);

    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    } catch {
      setError(
        "Браузер не смог запустить 3D-просмотр. Проверьте, включено ли аппаратное ускорение, или откройте сайт в другом браузере.",
      );
      setStatus("error");
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.domElement.setAttribute(
      "aria-label",
      "3D-модель кресла. Вращайте мышью, приближайте колёсиком.",
    );
    renderer.domElement.setAttribute("role", "img");
    renderer.domElement.tabIndex = 0;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#edf1ef");
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.maxPolarAngle = Math.PI / 2.02;
    controls.minPolarAngle = 0.18;
    controls.autoRotateSpeed = 1.2;
    controls.cursorStyle = "grab";

    // Ambient light keeps the shaded side visible; directional lights reveal the shape.
    scene.add(new THREE.AmbientLight("#ffffff", 1));
    const keyLight = new THREE.DirectionalLight("#fff6e9", 2.4);
    keyLight.position.set(4, 7, -5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    Object.assign(keyLight.shadow.camera, {
      left: -5,
      right: 5,
      top: 5,
      bottom: -5,
      near: 0.1,
      far: 25,
    });
    keyLight.shadow.normalBias = 0.035;
    keyLight.shadow.bias = -0.0002;
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight("#d8e7ef", 1);
    fillLight.position.set(-5, 3, 3);
    scene.add(fillLight);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(200, 200),
      new THREE.ShadowMaterial({ opacity: 0.16 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.012;
    ground.receiveShadow = true;
    scene.add(ground);

    const center = new THREE.Vector3();
    const viewDirection = new THREE.Vector3(1.1, 0.62, -1.25).normalize();
    let radius = 1.8;
    let ready = false;
    let loadMaterials: MTLLoader.MaterialCreator | null = null;

    const fitCamera = () => {
      const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
      const horizontalHalfFov = Math.atan(Math.tan(halfFov) * camera.aspect);
      const distance =
        (radius / Math.sin(Math.min(halfFov, horizontalHalfFov))) * 1.07;
      camera.position.copy(center).addScaledVector(viewDirection, distance);
      camera.near = radius / 100;
      camera.far = radius * 100;
      camera.updateProjectionMatrix();
      controls.target.copy(center);
      controls.minDistance = radius * 1.55;
      controls.maxDistance = distance * 2;
      controls.update();
      controls.saveState();
    };

    const resize = () => {
      const { width, height } = container.getBoundingClientRect();
      if (width === 0 || height === 0) return;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      if (ready) fitCamera();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    controlsRef.current = {
      reset() {
        controls.autoRotate = false;
        controls.reset();
      },
      zoom(factor) {
        const offset = camera.position.clone().sub(controls.target);
        offset.setLength(
          THREE.MathUtils.clamp(
            offset.length() * factor,
            controls.minDistance,
            controls.maxDistance,
          ),
        );
        camera.position.copy(controls.target).add(offset);
        controls.update();
      },
      autoRotate(enabled) {
        controls.autoRotate = enabled;
      },
    };

    const stopRotation = () => {
      controls.autoRotate = false;
      setRotating(false);
    };
    controls.addEventListener("start", stopRotation);
    const handleKey = (event: KeyboardEvent) => {
      const horizontal =
        event.key === "ArrowLeft"
          ? 0.15
          : event.key === "ArrowRight"
            ? -0.15
            : 0;
      const vertical =
        event.key === "ArrowUp" ? 0.12 : event.key === "ArrowDown" ? -0.12 : 0;
      if (horizontal || vertical) {
        event.preventDefault();
        stopRotation();
        controls.rotateLeft(horizontal);
        controls.rotateUp(vertical);
        controls.update();
      }
    };
    renderer.domElement.addEventListener("keydown", handleKey);

    const contextLost = (event: Event) => {
      event.preventDefault();
      renderer.setAnimationLoop(null);
      setError(
        "3D-просмотр остановлен браузером. Попробуйте загрузить модель ещё раз.",
      );
      setStatus("error");
    };
    renderer.domElement.addEventListener("webglcontextlost", contextLost);

    async function loadModel() {
      try {
        // MTL is loaded first, then its materials are passed to OBJLoader.
        const mtl = await new MTLLoader().loadAsync(product.materials);
        if (disposed) return;
        loadMaterials = mtl;
        mtl.preload();
        const model = await new OBJLoader()
          .setMaterials(mtl)
          .loadAsync(product.model);
        if (disposed) {
          disposeObject(model);
          return;
        }
        const bounds = new THREE.Box3().setFromObject(model);
        const size = bounds.getSize(new THREE.Vector3());
        const largestSide = Math.max(size.x, size.y, size.z);
        if (!Number.isFinite(largestSide) || largestSide <= 0)
          throw new Error("Invalid model bounds");
        model.scale.setScalar(2.8 / largestSide);
        bounds.setFromObject(model);
        const modelCenter = bounds.getCenter(new THREE.Vector3());
        model.position.set(-modelCenter.x, -bounds.min.y, -modelCenter.z);

        upholsteryRef.current = [];
        model.traverse((child) => {
          if (!(child instanceof THREE.Mesh)) return;
          child.castShadow = true;
          child.receiveShadow = true;
          const materials = Array.isArray(child.material)
            ? child.material
            : [child.material];
          materials.forEach((material: THREE.Material) => {
            if (material instanceof THREE.MeshPhongMaterial) {
              material.shininess = material.name === "metal" ? 65 : 8;
              if (material.name === "carpet") {
                material.color.set(colorRef.current);
                upholsteryRef.current.push(material);
              }
            }
          });
        });
        scene.add(model);
        const sphere = new THREE.Box3()
          .setFromObject(model)
          .getBoundingSphere(new THREE.Sphere());
        center.copy(sphere.center);
        radius = sphere.radius;
        ready = true;
        fitCamera();
        setStatus("ready");
      } catch (cause) {
        if (disposed) return;
        console.error("Model loading failed:", cause);
        setError(
          "Не удалось загрузить модель. Проверьте соединение и попробуйте ещё раз.",
        );
        setStatus("error");
      }
    }
    void loadModel();

    let previousTime = 0;
    renderer.setAnimationLoop((time) => {
      const delta = previousTime
        ? Math.min((time - previousTime) / 1000, 0.1)
        : 0;
      previousTime = time;
      controls.update(delta);
      renderer.render(scene, camera);
    });

    // React StrictMode can mount twice. Release the old WebGL context and listeners.
    return () => {
      disposed = true;
      renderer.setAnimationLoop(null);
      observer.disconnect();
      controls.removeEventListener("start", stopRotation);
      controls.dispose();
      renderer.domElement.removeEventListener("keydown", handleKey);
      renderer.domElement.removeEventListener("webglcontextlost", contextLost);
      disposeObject(scene);
      if (loadMaterials)
        Object.values(loadMaterials.materials).forEach((material) =>
          material.dispose(),
        );
      upholsteryRef.current = [];
      controlsRef.current = null;
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, [attempt]);

  function reset() {
    setRotating(false);
    controlsRef.current?.reset();
  }

  function toggleRotation() {
    const next = !rotating;
    setRotating(next);
    controlsRef.current?.autoRotate(next);
  }

  return (
    <section className="viewer" aria-label="Интерактивный просмотр товара">
      <div className="viewer-label">
        <Icon name="cube" size={17} />
        <span>3D-просмотр</span>
      </div>
      <div
        className="canvas-container"
        ref={containerRef}
        aria-busy={status === "loading"}
      />
      {status !== "ready" && (
        <div
          className="viewer-message"
          role={status === "error" ? "alert" : "status"}
        >
          {status === "loading" ? (
            <>
              <span className="loader" />
              <p>Загружаем кресло…</p>
            </>
          ) : (
            <>
              <p>{error}</p>
              <button
                className="text-button"
                onClick={() => setAttempt((value) => value + 1)}
              >
                Попробовать снова
              </button>
            </>
          )}
        </div>
      )}
      <div className="viewer-bottom">
        <p className="viewer-hint">
          <Icon name="hand" size={17} />
          <span>Вращайте мышью · приближайте колёсиком</span>
        </p>
        <div className="viewer-toolbar" aria-label="Управление 3D-просмотром">
          <button
            className={`tool-button rotate-button ${rotating ? "is-active" : ""}`}
            disabled={status !== "ready"}
            aria-pressed={rotating}
            onClick={toggleRotation}
          >
            <Icon name="rotate" size={18} />
            <span>Вращение</span>
          </button>
          <span className="toolbar-divider" />
          <button
            className="tool-button"
            disabled={status !== "ready"}
            aria-label="Приблизить модель"
            title="Приблизить"
            onClick={() => controlsRef.current?.zoom(0.85)}
          >
            <Icon name="plus" size={19} />
          </button>
          <button
            className="tool-button"
            disabled={status !== "ready"}
            aria-label="Отдалить модель"
            title="Отдалить"
            onClick={() => controlsRef.current?.zoom(1.15)}
          >
            <Icon name="minus" size={19} />
          </button>
          <button
            className="tool-button"
            disabled={status !== "ready"}
            aria-label="Сбросить ракурс"
            title="Сбросить ракурс"
            onClick={reset}
          >
            <Icon name="reset" size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
