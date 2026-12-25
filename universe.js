import * as THREE from 
    "https://cdn.jsdelivr.net/npm/three@0.176.0/build/three.module.js";

const canvas = document.getElementById("universe-canvas");

// Create the universe
const scene = new THREE.Scene();

scene.background = null;

const viewSize = 18;

const camera = new THREE.OrthographicCamera(
    -viewSize / 2,
     viewSize / 2,
     viewSize / 2,
    -viewSize / 2,
    0.1,
    1000
);

camera.position.set(0, 0, 30);
camera.lookAt(0, 0, 0);

// Create the renderer
const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    alpha: true
});
renderer.setClearColor(0x000000, 0);

renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
);

// Create Stella
const starGeometry = new THREE.SphereGeometry(
    2,
    64,
    64
);
const loader = new THREE.TextureLoader();
const texture = loader.load("assets/textures/sun.jpg");
texture.colorSpace = THREE.SRGBColorSpace;
const starMaterial = new THREE.MeshBasicMaterial({
    map: texture
});

const stella = new THREE.Mesh(
    starGeometry,
    starMaterial
);
scene.add(stella);
const planets = [];
function createPlanet(name, radius, color=0xffffff, distance, speed, texturePath) {
    const geometry = new THREE.SphereGeometry(
        radius,
        64,
        64
    );

    const loader = new THREE.TextureLoader();
    const texture = loader.load(texturePath);
    texture.colorSpace = THREE.SRGBColorSpace;

    const material = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 1,
        metalness: 0,
        map: texture
    });

    const planet = new THREE.Mesh(
        geometry,
        material
    );

    planet.name = name;
    planet.position.x = distance;

    scene.add(planet);
    planet.userData.distance = distance;
    planet.userData.speed = speed;
    planet.userData.radius = radius;
    planets.push(planet);

    const newOrbit = createOrbit(distance);
    scene.add(newOrbit);

    const sprite = createPlanetLabel(name);
    scene.add(sprite);
    planet.userData.label=sprite;

    return planet;
}

function createPlanetLabel(name) {
    const labelCanvas = document.createElement("canvas");
    labelCanvas.width = 512;
    labelCanvas.height = 128;
    const ctx = labelCanvas.getContext("2d");
    ctx.fillStyle = "#96b7b7";
    ctx.font = "36px Space Grotesk";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(name, labelCanvas.width/2, labelCanvas.height/2);
    const texture = new THREE.CanvasTexture(labelCanvas);
    const material = new THREE.SpriteMaterial({
        map: texture,
        transparent: true
    })
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(8, 2, 1);
    return sprite;
}

const ambientLight = new THREE.AmbientLight(
    0xffffff,
    0.15
);
scene.add(ambientLight);
const keyboard = createPlanet(
    "Keyboard",
    0.8,
    0x69bfa5,
    6,
    0.2,
    "assets/textures/earth.jpg"
);

const riscv = createPlanet(
    "Risc-v",
    0.4,
    0x9c4406,
    4,
    0.1,
    "assets/textures/earth.jpg"
);

const rev = createPlanet(
    "Rev",
    0.6,
    0x9c4406,
    8,
    0.1,
    "assets/textures/earth.jpg"
);

function createGlowTexture() {
    const glowCanvas = document.createElement("canvas");

    glowCanvas.width = 256;
    glowCanvas.height = 256;

    const ctx = glowCanvas.getContext("2d");

    const gradient = ctx.createRadialGradient(
        128, 128, 0,
        128, 128, 128
    );

    gradient.addColorStop(0, "rgba(255, 220, 140, 1)");
    gradient.addColorStop(0.3, "rgba(255, 180, 70, 0.5)");
    gradient.addColorStop(0.6, "rgba(255, 130, 30, 0.12)");
    gradient.addColorStop(1, "rgba(255, 100, 0, 0)");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);

    return new THREE.CanvasTexture(glowCanvas);
}
function createOrbit(radius) {
    const points = [];
    for(let i=0;i<128;i++){
        const angle=2*Math.PI*i/128;
        const element=new THREE.Vector3(Math.cos(angle)*radius, Math.sin(angle)*radius, 0)
        points.push(element);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setFromPoints(points);
    const material=new THREE.LineBasicMaterial({
    color: 0x96b7b7,
    transparent: true,
    opacity: 0.3
    });
    return new THREE.LineLoop(geometry, material);
}

function animate(timestamp) {
    let index = 0;
    stella.rotation.y=timestamp/3000;
    for (const planet of planets){
        let angle = planet.userData.speed*timestamp/1000;
        if(angle>=2*Math.PI){
            angle=angle%(2*Math.PI);
        }
        planet.rotation.y=timestamp/2000;
        planet.position.set(planet.userData.distance*Math.cos(angle+index*Math.PI*0.3), planet.userData.distance*Math.sin(angle+index*Math.PI*0.3), 0);
        index=index+1;
        const sprite = planet.userData.label;
        sprite.position.set(planet.position.x, planet.position.y-planet.userData.radius-0.5, planet.position.z);
    }
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

const glowMaterial = new THREE.SpriteMaterial({
    map: createGlowTexture(),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false
});

const glow = new THREE.Sprite(glowMaterial);

glow.scale.set(8, 8, 1);

stella.add(glow);

const stellaLight = new THREE.PointLight(
    0xffe4b5,
    250,
    0,
    2
);

stella.add(stellaLight);

function renderUniverse() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    if (width === 0 || height === 0) {
        return;
    }

    renderer.setSize(width, height, false);

    const aspect = width / height;

    camera.left = -viewSize * aspect / 2;
    camera.right = viewSize * aspect / 2;
    camera.top = viewSize / 2;
    camera.bottom = -viewSize / 2;

    camera.updateProjectionMatrix();

    renderer.render(scene, camera);
}

const observer = new ResizeObserver(renderUniverse);

observer.observe(canvas);