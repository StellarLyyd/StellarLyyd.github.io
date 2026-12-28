import * as THREE from 
    "https://cdn.jsdelivr.net/npm/three@0.176.0/build/three.module.js";

const canvas = document.getElementById("universe-canvas");
const exploration = document.getElementById("exploration");
const backButton = document.getElementById("back-button");
backButton.hidden = true;
// Create the universe
const scene = new THREE.Scene();

scene.background = null;
let state = "EXPLORING";
let selectedPlanet = null;
let departurePlanet = null;

let animationStartTime = 0;
let startPosition = new THREE.Vector3();
let startZoom = 1;

const viewSize = 18;
function createPlanetTexture(texturePath, logoPath) {
    const textureCanvas = document.createElement("canvas");
    textureCanvas.width = 2048;
    textureCanvas.height = 1024;

    const ctx = textureCanvas.getContext("2d");

    const texture = new THREE.CanvasTexture(textureCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const image = new Image();
    image.onload = function() {
        ctx.drawImage(image, 0, 0, 2048, 1024);
        texture.needsUpdate = true;
        const image2 = new Image();
        image2.onload = function() {
            const logoWidth = 600;
            const logoHeight = logoWidth
                * image2.naturalHeight / image2.naturalWidth;

            ctx.drawImage(image2, 1024-logoWidth/2, 512-logoHeight/2, logoWidth, logoHeight);
            texture.needsUpdate = true;
        };
        image2.src = logoPath;
    };
    image.src = texturePath;
    return texture;
}

function createEmissionTexture(logoPath) {
    // Create a 2048 x 1024 canvas
    const textureCanvas = document.createElement("canvas");
    textureCanvas.width = 2048;
    textureCanvas.height = 1024;
    // Fill the canvas with black
    const ctx = textureCanvas.getContext("2d");
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, 2048, 1024);
    // Create CanvasTexture
    const texture = new THREE.CanvasTexture(textureCanvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    // Load the logo
    const image = new Image();
    // Draw the logo at the center
    image.onload = function() {
    const logoWidth = 600;
    const logoHeight = logoWidth * image.naturalHeight / image.naturalWidth;
        ctx.drawImage(image, 1024-logoWidth/2, 512-logoHeight/2, logoWidth, logoHeight);
        texture.needsUpdate = true;
    };
    image.src = logoPath;
    return texture;
}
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
function createPlanet(name, radius, color=0xffffff, distance, speed, texturePath, logoPath=null) {
    const geometry = new THREE.SphereGeometry(
        radius,
        64,
        64
    );

    const loader = new THREE.TextureLoader();

    let texture;
    let emissionTexture = null;
    if (logoPath==null){
        texture = loader.load(texturePath);
    }else{
        texture = createPlanetTexture(texturePath, logoPath);
        emissionTexture = createEmissionTexture(logoPath);
    }
    texture.colorSpace = THREE.SRGBColorSpace;

    const material = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 1,
        metalness: 0,
        map: texture,
        emissive: logoPath === null ? 0x000000 : 0xffffff,
        emissiveMap: emissionTexture,
        emissiveIntensity: 0.8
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
    labelCanvas.width = 2048;
    labelCanvas.height = 512;
    const ctx = labelCanvas.getContext("2d");
    ctx.fillStyle = "#96b7b7";
    ctx.font = "144px Space Grotesk";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(name, labelCanvas.width/2, labelCanvas.height/2);
    const texture = new THREE.CanvasTexture(labelCanvas);

    texture.generateMipmaps = false;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    const material = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthTest: false,
        depthWrite: false
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(8, 2, 1);
    sprite.renderOrder = 10;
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
    "assets/textures/earth.jpg",
    "assets/textures/cat-logo.png"
);

const riscv = createPlanet(
    "Risc-v",
    0.4,
    0x9c4406,
    4,
    0.1,
    "assets/textures/mercury.jpg"
);

const rev = createPlanet(
    "Rev",
    0.6,
    0x9c4406,
    8,
    0.1,
    "assets/textures/neptune.jpg",
    "assets/textures/rev-logo.png"
);
createNavigationPanel();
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
function beginAnimation(newState) {
    // Record current camera position
    startPosition.copy(camera.position);
    // Record current camera zoom
    startZoom = camera.zoom;
    // Record animation start time
    animationStartTime = performance.now();
    // Change state
    state = newState;
    // Update navigation UI
    updateNavigationUI();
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
    scene.updateMatrixWorld(true);
    raycaster.setFromCamera(mouse, camera);
    const arr = raycaster.intersectObjects(planets, false);
    if (arr.length != 0 && state == "EXPLORING"){
        canvas.style.cursor = "pointer";
    }else{
        canvas.style.cursor = "default";
    }
    const visibleWidth = (camera.right - camera.left) / camera.zoom;
    if (state == "APPROACHING") {
        const duration = 1800;
        const progress = THREE.MathUtils.clamp(
            (timestamp - animationStartTime) / duration,
            0, 1
        );
        const alpha = THREE.MathUtils.smoothstep(progress, 0, 1);
        const currentZoom = startZoom+(5-startZoom)*alpha;
        camera.zoom = currentZoom;
        const visibleWidth1 = (camera.right - camera.left) / currentZoom;
        const target = new THREE.Vector3(selectedPlanet.position.x+visibleWidth1*0.25, selectedPlanet.position.y, 30);
        camera.position.lerpVectors(startPosition, target, alpha);
        camera.updateProjectionMatrix();
        
        if (progress >= 1) {
            state = "INSPECTING";
            backButton.hidden = false;
            updateNavigationUI();
        }

    }
    else if (state == "INSPECTING") {
        camera.position.set(
            selectedPlanet.position.x+visibleWidth*0.25,
            selectedPlanet.position.y,
            30
        );
    }
    else if (state == "RETURNING"){
        const duration = 1800;
        const progress = THREE.MathUtils.clamp(
            (timestamp - animationStartTime) / duration,
            0, 1
        );
        const alpha = THREE.MathUtils.smoothstep(progress, 0, 1);
        const currentZoom = startZoom+(1-startZoom)*alpha;
        camera.zoom = currentZoom;
        const visibleWidth1 = (camera.right - camera.left) / currentZoom;
        const target = new THREE.Vector3(0, 0, 30);
        camera.position.lerpVectors(startPosition, target, alpha);
        camera.updateProjectionMatrix();

        if (progress >= 1) {
            state = "EXPLORING";
            backButton.hidden = true;
            updateNavigationUI();
            selectedPlanet = null;
        }
    }
    else if (state == "DEPARTING"){
        const duration = 1000;
        const progress = THREE.MathUtils.clamp(
            (timestamp - animationStartTime) / duration,
            0, 1
        );
        const alpha = THREE.MathUtils.smoothstep(progress, 0, 1);
        const currentZoom = startZoom+(1.5-startZoom)*alpha;
        camera.zoom = currentZoom;
        const visibleWidth1 = (camera.right - camera.left) / currentZoom;
        const target = new THREE.Vector3(departurePlanet.position.x+visibleWidth1*0.25, departurePlanet.position.y, 30);
        camera.position.lerpVectors(startPosition, target, alpha);
        camera.updateProjectionMatrix();

        if (progress >= 1) {
            departurePlanet = null;
            beginAnimation("APPROACHING");
        }
    }
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2(2, 2);
backButton.addEventListener("click", onReturn);

function onReturn(event) {
    if (state === "INSPECTING") {
        backButton.hidden = true;
        beginAnimation("RETURNING");
    }
}
function onPointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    const localX = event.clientX - rect.left;
    const localY = event.clientY - rect.top;
    mouse.x = (localX-rect.width/2)*2/rect.width;
    mouse.y = -(localY-rect.height/2)*2/rect.height;
}

function onPointerLeave(event) {
    mouse.set(2, 2);
    canvas.style.cursor = "default";
}
function onPlanetClick(event) {
    if (state == "EXPLORING"){
        onPointerMove(event);
        scene.updateMatrixWorld(true);
        raycaster.setFromCamera(mouse, camera);
        const arr = raycaster.intersectObjects(planets, false);
        if (arr.length != 0){
            navigateToPlanet(arr[0].object);
        }
    }
}

function navigateToPlanet(planet) {
    if (state=="EXPLORING"){
        selectedPlanet=planet;
        backButton.hidden = true;
        beginAnimation("APPROACHING");
        updateNavigationUI();
    } else if (state=="INSPECTING"){
        if (planet === selectedPlanet) {
            return;
        }
        departurePlanet=selectedPlanet;
        selectedPlanet=planet;
        backButton.hidden = true;
        beginAnimation("DEPARTING");
        updateNavigationUI();
    }
}

function createNavigationPanel() {
    const panel = document.getElementById("destination-list");

    for (const planet of planets) {
        // Create button
        const button = document.createElement("button");
        // Set planet name
        button.textContent = planet.name;
        // Apply CSS class
        button.classList.add("button")
        // Register click event
        button.addEventListener("click", () => {
            navigateToPlanet(planet);
        });
        // Append button to panel
        panel.appendChild(button);
    }
}
canvas.addEventListener("pointermove", onPointerMove);
canvas.addEventListener("pointerleave", onPointerLeave);
canvas.addEventListener("click", onPlanetClick);

const navigationPanel = document.getElementById("navigation-panel");
const navigationToggle = document.getElementById("navigation-toggle");
const destinationList = document.getElementById("destination-list");
destinationList.hidden=true;

function toggleNavigation(){
    if (destinationList.hidden){
        destinationList.hidden=false;
    } else {
        destinationList.hidden=true;
    }
}

navigationToggle.addEventListener("click", () => {
    toggleNavigation();
});

function updateNavigationUI(){
    destinationList.hidden=true;
    if (state=="EXPLORING" || state=="INSPECTING"){
        navigationToggle.hidden = false;
    } else if (state=="APPROACHING" || state=="DEPARTING" || state=="RETURNING"){
        navigationToggle.hidden = true;
    }
}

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