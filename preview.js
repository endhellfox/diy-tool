import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { GLTFExporter } from "three/addons/exporters/GLTFExporter.js";
import { VRMLoaderPlugin } from "@pixiv/three-vrm";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { textToSpec } from "./nl_engine.js";

// ==========================================
// 🌟 资产清单 (Manifest)
// 注意：如果你运行了 node update_list.js，这里的代码会被自动覆盖更新。
// 所以不用担心手动修改的问题，随便填几个初始值就行。
// ==========================================
const assetsManifest = {
  "hair": [
    {
      "name": "halo1",
      "file": "halo1.glb"
    }
  ],
  "shoes": [],
  "body": [
    {
      "name": "tail1",
      "file": "tail1.glb"
    },
    {
      "name": "tail2",
      "file": "tail2.glb"
    }
  ]
};

// --- 1. 初始化 3D 场景 ---
const container = document.getElementById("canvas-container");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1a2e);

// 获取容器宽高，防止渲染成黑屏
const width = container.clientWidth || window.innerWidth - 250;
const height = container.clientHeight || window.innerHeight;

const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 20);
camera.position.set(0, 1.2, 3.5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(width, height);
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);

// 灯光
scene.add(new THREE.AmbientLight(0xffffff, 1.2));
const dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
dirLight.position.set(1, 3, 2);
scene.add(dirLight);

let vrm = null;
const clock = new THREE.Clock();
const loader = new GLTFLoader();
loader.register((parser) => new VRMLoaderPlugin(parser));

// 记录当前挂载的零件
const currentParts = {};

// --- 2. 加载基础 VRM 模型 ---
loader.load("/assets/base.vrm", (gltf) => {
    vrm = gltf.userData.vrm;
    vrm.scene.rotation.y = 0; 
    scene.add(vrm.scene);
    console.log("VRM 模型加载成功！");
    
    // 自动对焦镜头到角色胸部高度
    controls.target.set(0, vrm.scene.position.y + 1.0, 0);
    camera.lookAt(controls.target);
    controls.update();

    // 生成左侧 UI 列表
    renderUI();
  },
  undefined,
  (error) => console.error("模型加载失败：", error)
);

// --- 3. 核心：模块化挂载函数 ---
function loadAndAttachPart(fileName, boneName, partType) {
  if (!vrm) return;

  // 如果已经穿了同样的零件，就不重复执行
  if (currentParts[partType] && currentParts[partType].userData.fileName === fileName) return;

  // 脱掉旧零件
  if (currentParts[partType]) {
    currentParts[partType].parent.remove(currentParts[partType]);
    currentParts[partType] = null;
  }

  loader.load(`/assets/parts/${fileName}`, (gltf) => {
    const part = gltf.scene;
    part.userData.fileName = fileName;
    
    // 找到对应的骨骼节点
    const bone = vrm.humanoid.getNormalizedBoneNode(boneName);
    if (bone) {
      bone.add(part);
      
      // ⚠️ 如果挂载后的零件太大或太小，请修改这里的 scale
      // 如果位置不对（比如飞在天上），请修改 position 的 x, y, z
      part.scale.set(1, 1, 1); 
      part.position.set(0, 0, 0);

      currentParts[partType] = part;
      console.log(`✅ 成功挂载: ${fileName} 到 ${boneName}`);
      updateUIState();
    } else {
      console.warn(`❌ 找不到骨骼: ${boneName}`);
    }
  }, undefined, (err) => console.error("零件加载失败:", err));
}

// 卸载零件
function removePart(partType) {
  if (currentParts[partType]) {
    currentParts[partType].parent.remove(currentParts[partType]);
    currentParts[partType] = null;
    console.log(`🗑️ 已卸载: ${partType}`);
    updateUIState();
  }
}

// --- 4. 生成左侧列表 UI ---
function renderUI() {
  // 清空旧的列表
  document.getElementById("list-hair").innerHTML = "";
  document.getElementById("list-shoes").innerHTML = "";
  document.getElementById("list-body").innerHTML = "";

  for (const category in assetsManifest) {
    const listContainer = document.getElementById(`list-${category}`);
    if (!listContainer) continue;

    // 1. 添加“无”按钮（用于脱下该部位的装备）
    const noneBtn = document.createElement("div");
    noneBtn.className = "part-item";
    noneBtn.dataset.category = category;
    noneBtn.dataset.file = "";
    noneBtn.innerHTML = `<span>无</span>`;
    noneBtn.onclick = () => removePart(category);
    listContainer.appendChild(noneBtn);

    // 2. 遍历清单渲染实际零件
    assetsManifest[category].forEach(asset => {
      const btn = document.createElement("div");
      btn.className = "part-item";
      btn.dataset.category = category;
      btn.dataset.file = asset.file;
      btn.innerHTML = `<span>${asset.name}</span>`;
      
      // 绑定点击事件
      btn.onclick = () => {
        let boneName = "hips"; // 默认挂载到臀部（骨盆）
        
        // 根据分类决定绑定的骨骼
        if (category === "hair") boneName = "head";
        if (category === "shoes") boneName = "leftFoot"; 
        if (asset.file.toLowerCase().includes("tail")) boneName = "hips"; // 尾巴挂骨盆
        
        loadAndAttachPart(asset.file, boneName, category);
      };
      
      listContainer.appendChild(btn);
    });
  }
  updateUIState();
}

// --- 5. 更新 UI 的高亮状态 ---
function updateUIState() {
  document.querySelectorAll('.part-item').forEach(el => {
    const cat = el.dataset.category;
    const file = el.dataset.file;
    
    if (file === "") {
      // 如果是“无”按钮，且当前这个部位确实没东西，就高亮
      el.classList.toggle('active', !currentParts[cat]);
    } else {
      // 如果当前挂载的文件名等于按钮上的文件名，就高亮
      const isActive = currentParts[cat] && currentParts[cat].userData.fileName === file;
      el.classList.toggle('active', isActive);
    }
  });
}

// --- 6. 自然语言控制按钮 ---
document.getElementById("apply").onclick = () => {
  const inputText = document.getElementById("prompt").value;
  console.log("解析结果:", textToSpec(inputText));

  if (inputText.includes("鞋")) {
    loadAndAttachPart("shoes.glb", "leftFoot", "shoes");
  }
};
// --- 🌟 零件微调面板逻辑 ---
let activeTuningPart = null;

// 监听滑条变化
const scaleSlider = document.getElementById("p-scale");
const ySlider = document.getElementById("p-y");
const zSlider = document.getElementById("p-z");

function applyTuning() {
  if (!activeTuningPart) return;
  
  const s = parseFloat(scaleSlider.value);
  const y = parseFloat(ySlider.value);
  const z = parseFloat(zSlider.value);
  
  activeTuningPart.scale.set(s, s, s);
  activeTuningPart.position.set(0, y, z);
  
  document.getElementById("val-scale").innerText = s;
  document.getElementById("val-y").innerText = y;
  document.getElementById("val-z").innerText = z;
}

scaleSlider.oninput = applyTuning;
ySlider.oninput = applyTuning;
zSlider.oninput = applyTuning;

// 把这段代码插到 loadAndAttachPart 函数里面（成功挂载后）：
/*
      currentParts[partType] = part;
      console.log(`✅ 成功挂载: ${fileName} 到 ${boneName}`);
      updateUIState();
      
      // 👇 新增：激活微调面板
      activeTuningPart = part;
      document.getElementById("tuning-panel").style.display = "block";
      // 每次挂载新零件时，把滑条归位
      scaleSlider.value = 1;
      ySlider.value = 0;
      zSlider.value = 0;
      applyTuning();
*/

// --- 7. 渲染循环 ---
renderer.setAnimationLoop(() => {
  const delta = clock.getDelta();
  if (vrm) vrm.update(delta);
  controls.update();
  renderer.render(scene, camera);
});

// 窗口自适应
addEventListener("resize", () => {
  const w = container.clientWidth;
  const h = container.clientHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});