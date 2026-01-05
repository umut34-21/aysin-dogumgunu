let scene, camera, renderer, controls;
let cakeModel, giftModel;
let giftMixer, cakeMixer;
let giftAction;
let starSystem; 
let clock = new THREE.Clock();

init();
animate();

function init() {
    // 1. SAHNE KURULUMU
    scene = new THREE.Scene();
    
    // 2. KAMERA (Geniş açı için geriye aldık)
    camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 3, 12); 

    // 3. RENDERER (Şeffaf)
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x000000, 0); 
    renderer.shadowMap.enabled = true;
    document.getElementById('canvas-container').appendChild(renderer.domElement);

    // 4. IŞIKLAR
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8); 
    scene.add(ambientLight);
    
    const spotLight = new THREE.SpotLight(0xffddaa, 1.5);
    spotLight.position.set(5, 15, 5);
    spotLight.castShadow = true;
    scene.add(spotLight);

    // 5. YILDIZ TOZU EFEKTİ (Sihirli ortam)
    createStarDust();

    // 6. KONTROLLER
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false; 
    controls.enablePan = false;
    controls.minPolarAngle = Math.PI / 3; 
    controls.maxPolarAngle = Math.PI / 2;

    // --- MODELLERİ YÜKLE ---
    const loader = new THREE.GLTFLoader();

    // PASTA (KÜÇÜLTÜLMÜŞ)
    loader.load('assets/cake.glb', (gltf) => {
        cakeModel = gltf.scene;
        // Pasta Boyutu (Çok büyükse burayı düşür: 0.2 ideal)
        cakeModel.scale.set(0.2, 0.2, 0.2); 
        cakeModel.position.set(0, -10, 0); 
        cakeModel.visible = false;
        
        cakeModel.traverse((node) => {
            if(node.isMesh) { node.castShadow = true; node.receiveShadow = true; }
        });

        scene.add(cakeModel);

        if (gltf.animations.length > 0) {
            cakeMixer = new THREE.AnimationMixer(cakeModel);
            gltf.animations.forEach((clip) => cakeMixer.clipAction(clip).play());
        }
    });

    // HEDİYE KUTUSU
    loader.load('assets/giftbox.glb', (gltf) => {
        giftModel = gltf.scene;
        giftModel.scale.set(0.3, 0.3, 0.3); 
        giftModel.position.set(0, -1, 0);
        giftModel.visible = false;
        scene.add(giftModel);

        if (gltf.animations.length > 0) {
            giftMixer = new THREE.AnimationMixer(giftModel);
            giftAction = giftMixer.clipAction(gltf.animations[0]);
            giftAction.setLoop(THREE.LoopOnce);
            giftAction.clampWhenFinished = true;
        }
    });

    // --- SENARYO ---

    // 1. BAŞLAT
    document.getElementById('btn-start').addEventListener('click', () => {
        // Intro'yu yumuşakça yok et (autoAlpha önemli!)
        gsap.to("#screen-intro", { autoAlpha: 0, duration: 1 });
        
        // Pastayı getir
        gsap.set("#screen-cake", { autoAlpha: 1, delay: 0.5 }); 
        document.getElementById('screen-cake').classList.remove('hidden');

        if (cakeModel) {
            cakeModel.visible = true;
            gsap.to(cakeModel.position, { y: -2, duration: 2.5, ease: "elastic.out(1, 0.5)" });
        }
    });

    // 2. SAHTE ÜFLEME
    document.getElementById('btn-fake-blow').addEventListener('click', () => {
        const modal = document.getElementById('wish-modal');
        gsap.to(modal, { autoAlpha: 1, duration: 0.5 });
        gsap.from(".modal-card", { scale: 0, rotation: 15, duration: 0.6, ease: "back.out" });
    });

    // 3. DİLEK GÖNDERME (FIXED: Tıklama sorunu çözüldü)
    document.getElementById('btn-send-wish').addEventListener('click', () => {
        celebrate(0.5); 

        // Kartı uçur
        gsap.to(".modal-card", { y: -800, rotation: -20, opacity: 0, duration: 0.8, ease: "back.in(1.7)" });

        // MODALI TAMAMEN KAPAT (Blur ve tıklama engelini kaldırır)
        gsap.to("#wish-modal", { autoAlpha: 0, duration: 0.5, delay: 0.2 });

        // Mesajı göster
        const msg = document.getElementById('sending-msg');
        msg.classList.remove('hidden');
        gsap.fromTo(msg, { autoAlpha: 0, scale: 0.5 }, { autoAlpha: 1, scale: 1, duration: 0.5 });

        // Bekle ve devam et
        setTimeout(() => {
            gsap.to(msg, { autoAlpha: 0 }); 
            document.getElementById('btn-fake-blow').style.display = 'none';
            
            const realBtn = document.getElementById('btn-real-blow');
            realBtn.classList.remove('hidden');
            gsap.fromTo(realBtn, { scale: 0, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 1, ease: "elastic.out" });

        }, 3000);
    });

    // 4. GERÇEK ÜFLEME
    document.getElementById('btn-real-blow').addEventListener('click', () => {
        gsap.to(cakeModel.scale, { x: 0, y: 0, z: 0, duration: 0.5, ease: "back.in(2)" });
        gsap.to("#btn-real-blow", { autoAlpha: 0 });

        setTimeout(() => {
            cakeModel.visible = false;
            
            // Ekran değiştir
            gsap.to("#screen-cake", { autoAlpha: 0 });
            gsap.set("#screen-gift", { autoAlpha: 1 });
            document.getElementById('screen-gift').classList.remove('hidden');
            
            giftModel.visible = true;
            giftModel.scale.set(0,0,0);
            gsap.to(giftModel.scale, { x: 0.3, y: 0.3, z: 0.3, duration: 2, ease: "elastic.out(1, 0.5)" });
            
            gsap.from("#gift-title", { y: -50, opacity: 0, duration: 1, delay: 0.5 });
        }, 1000);
    });

    // 5. HEDİYE AÇMA
    window.addEventListener('click', (event) => {
        // Hediye ekranı görünür değilse tıklama yapma
        if (window.getComputedStyle(document.getElementById('screen-gift')).opacity == '0') return;

        const raycaster = new THREE.Raycaster();
        const mouse = new THREE.Vector2();
        mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
        mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
        raycaster.setFromCamera(mouse, camera);

        if (giftModel) {
            const intersects = raycaster.intersectObject(giftModel, true);
            if (intersects.length > 0) {
                if (giftAction && !giftAction.isRunning()) {
                    giftAction.play();
                    
                    const title = document.getElementById('gift-title');
                    title.innerText = "🎉 İYİ Kİ DOĞDUN AYŞİN! 🎉";
                    title.style.color = "#ffeaa7";
                    
                    celebrate(3); 
                }
            }
        }
    });

    window.addEventListener('resize', onResize);
}

// --- YILDIZ TOZU (Particles) ---
function createStarDust() {
    const geometry = new THREE.BufferGeometry();
    const count = 600; 
    const positions = new Float32Array(count * 3);
    for(let i = 0; i < count * 3; i++) {
        positions[i] = (Math.random() - 0.5) * 25; 
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
        size: 0.1, color: 0xffffff, transparent: true, opacity: 0.7,
    });
    starSystem = new THREE.Points(geometry, material);
    scene.add(starSystem);
}

function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
    requestAnimationFrame(animate);
    const delta = clock.getDelta();
    if (giftMixer) giftMixer.update(delta);
    if (cakeMixer) cakeMixer.update(delta);
    
    if (starSystem) {
        starSystem.rotation.y += 0.001; // Yıldızlar dönsün
    }
    controls.update();
    renderer.render(scene, camera);
}

function celebrate(durationSec) {
    var duration = durationSec * 1000;
    var animationEnd = Date.now() + duration;
    var defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };
    var interval = setInterval(function() {
        var timeLeft = animationEnd - Date.now();
        if (timeLeft <= 0) return clearInterval(interval);
        var particleCount = 50 * (timeLeft / duration);
        confetti(Object.assign({}, defaults, { particleCount, origin: { x: Math.random(), y: Math.random() - 0.2 } }));
    }, 250);
}

// --- AYŞİN'E ÖZEL NOTLAR (YAKIN ARKADAŞ & İLTİFAT MODU) ---
const loveNotes = [
    "İyi ki doğdun Ayşin! 🎂",
    "Gülüşün ortamı aydınlatıyor ✨",
    "Seninle her şey daha eğlenceli 🎈",
    "Birlikteyken zaman duruyor ⏳",
    "Yerin bende çok ayrı... 💙",
    "İyi ki varsın, iyi ki tanıdım 🍀",
    "Gözlerin hep böyle gülsün 😊",
    "En favori insanım sensin! 🌟",
    "Pastadan rol çalıyorsun 😉",
    "Enerjin hiç bitmesin ⚡",
    "Sendeki ışık kimsede yok 💫",
    "Bugün senin günün! 👑"
];

function spawnNote() {
    const container = document.getElementById('floating-notes-container');
    if (!container) return;

    const note = document.createElement('div');
    note.classList.add('note');
    const randomColor = Math.floor(Math.random() * 3) + 1; // 1, 2 veya 3
    note.classList.add(`c${randomColor}`);
    
    note.innerText = loveNotes[Math.floor(Math.random() * loveNotes.length)];

    const randomX = Math.random() * 80 + 10; 
    const randomY = Math.random() * 80 + 10;
    note.style.left = `${randomX}%`;
    note.style.top = `${randomY}%`;
    note.style.opacity = 0;
    note.style.transform = `scale(0.5) rotate(${Math.random() * 20 - 10}deg)`;

    container.appendChild(note);

    const tl = gsap.timeline({ onComplete: () => { note.remove(); } });
    tl.to(note, { opacity: 1, scale: 1, duration: 0.5, ease: "back.out" })
      .to(note, { y: -50, duration: 4, ease: "none" }) // Yavaşça yukarı kay
      .to(note, { opacity: 0, scale: 0.5, duration: 0.5 }, "-=0.5");
}

// Notları fırlatmaya başla
setInterval(spawnNote, 2500);
setTimeout(() => spawnNote(), 1000);