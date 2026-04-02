// Busy House — Product Landing Page JavaScript
// Scroll-driven animations with canvas frame rendering

// ========================================
// CONFIGURATION
// ========================================
const FRAME_COUNT = 120;
const FRAME_SPEED = 1.2; // Slower speed for longer scroll
const IMAGE_SCALE = 0.88;
const frames = [];
let currentFrame = 0;
let isLoading = true;

// ========================================
// DOM ELEMENTS
// ========================================
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const loader = document.getElementById('loader');
const loaderBar = document.getElementById('loader-bar');
const loaderPercent = document.getElementById('loader-percent');
const canvasWrap = document.querySelector('.canvas-wrap');
const darkOverlay = document.getElementById('dark-overlay');
const scrollContainer = document.getElementById('scroll-container');
const siteHeader = document.querySelector('.site-header');

// ========================================
// LENIS SMOOTH SCROLL
// ========================================
const lenis = new Lenis({
    duration: 1.2,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 2
});

lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);

// ========================================
// FRAME PRELOADER
// ========================================
async function preloadFrames() {
    const loadBatch = async (start, end) => {
        const promises = [];
        for (let i = start; i < end && i < FRAME_COUNT; i++) {
            const frameNum = String(i).padStart(4, '0');
            const img = new Image();
            img.src = `frames/frame_${frameNum}.jpg`;
            frames[i] = img;
            promises.push(
                new Promise((resolve) => {
                    img.onload = resolve;
                    img.onerror = resolve;
                })
            );
        }
        await Promise.all(promises);
    };

    await loadBatch(0, 10);
    updateLoader(8);

    const batchSize = 15;
    for (let i = 10; i < FRAME_COUNT; i += batchSize) {
        await loadBatch(i, i + batchSize);
        const progress = Math.round(((i + batchSize) / FRAME_COUNT) * 100);
        updateLoader(Math.min(progress, 100));
    }

    setTimeout(() => {
        loader.classList.add('hidden');
        isLoading = false;
        initHeroAnimations();
    }, 400);
}

function updateLoader(percent) {
    loaderBar.style.width = `${percent}%`;
    loaderPercent.textContent = `${percent}%`;
}

// ========================================
// CANVAS SETUP & RENDERING
// ========================================
function setupCanvas() {
    const dpr = window.devicePixelRatio || 1;
    const containerWidth = window.innerWidth * 0.66;
    canvas.width = containerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    ctx.scale(dpr, dpr);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
}

function drawFrame(index) {
    const img = frames[index];
    if (!img || !img.complete) return;

    const containerWidth = window.innerWidth * 0.66;
    const cw = containerWidth;
    const ch = window.innerHeight;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    const scale = Math.max(cw / iw, ch / ih) * IMAGE_SCALE;
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (cw - dw) / 2;
    const dy = (ch - dh) / 2;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, dx, dy, dw, dh);
}

// ========================================
// LOOPING FRAME CALCULATION
// ========================================
function getLoopedFrameIndex(progress) {
    // Progress goes from 0 to 1 over the entire scroll
    // We want the video to loop/pin-pong during the scroll
    const totalFrames = FRAME_COUNT;

    // Calculate frame position with looping
    // Use a sine wave pattern for smooth back-and-forth
    const loopProgress = progress * 2; // Multiply to get more cycles
    const normalizedProgress = loopProgress % 2; // 0 to 2

    let frameIndex;
    if (normalizedProgress <= 1) {
        // Forward: 0 to totalFrames
        frameIndex = Math.floor(normalizedProgress * (totalFrames - 1));
    } else {
        // Backward: totalFrames to 0
        frameIndex = Math.floor((2 - normalizedProgress) * (totalFrames - 1));
    }

    return Math.min(Math.max(frameIndex, 0), totalFrames - 1);
}

// ========================================
// HERO ANIMATIONS (Start immediately)
// ========================================
function initHeroAnimations() {
    const heroSection = document.querySelector('.section-hero');
    if (!heroSection) return;

    const heroWords = heroSection.querySelectorAll('.hero-heading .word');
    const heroLabel = heroSection.querySelector('.section-label');
    const heroTagline = heroSection.querySelector('.hero-tagline');
    const heroCta = heroSection.querySelector('.hero-cta');
    const scrollIndicator = heroSection.querySelector('.scroll-indicator');

    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

    tl.from(heroLabel, { y: 30, opacity: 0, duration: 0.8 }, 0.2)
      .from(heroWords, { y: '100%', opacity: 0, duration: 1, stagger: 0.1 }, 0.4)
      .from(heroTagline, { y: 30, opacity: 0, duration: 0.8 }, 0.9)
      .from(heroCta, { y: 20, opacity: 0, duration: 0.6 }, 1.1)
      .from(scrollIndicator, { y: 20, opacity: 0, duration: 0.6 }, 1.3);
}

// ========================================
// SCROLL-DRIVEN VIDEO + SECTIONS
// ========================================
function initScrollVideo() {
    const scrollIndicator = document.querySelector('.section-hero .scroll-indicator');

    ScrollTrigger.create({
        trigger: scrollContainer,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.5,
        onUpdate: (self) => {
            const p = self.progress;

            // Fade out scroll indicator when scrolling starts
            if (scrollIndicator) {
                scrollIndicator.style.opacity = Math.max(0, 1 - p * 20);
            }

            // Update canvas frame with looping
            const frameIndex = getLoopedFrameIndex(p);
            if (frameIndex !== currentFrame && !isLoading) {
                currentFrame = frameIndex;
                requestAnimationFrame(() => drawFrame(currentFrame));
            }
        }
    });
}

// ========================================
// SECTION ANIMATION SYSTEM
// ========================================
function setupSectionAnimation(section) {
    const type = section.dataset.animation;
    const persist = section.dataset.persist === 'true';
    const enter = parseFloat(section.dataset.enter) / 100;
    const leave = parseFloat(section.dataset.leave) / 100;

    const children = section.querySelectorAll(
        '.section-label, .section-heading, .section-body, .section-link, ' +
        '.feature-list li, .material-note, .certifications, .benefits-grid, ' +
        '.cta-buttons, .cta-note, .hero-heading .word, .hero-tagline, .hero-cta'
    );

    const midPoint = (enter + leave) / 2;
    section.style.top = `${midPoint * 100}%`;

    const tl = gsap.timeline({ paused: true });

    switch (type) {
        case 'fade-up':
            tl.from(children, {
                y: 50, opacity: 0, stagger: 0.12, duration: 0.9, ease: 'power3.out'
            });
            break;
        case 'slide-left':
            tl.from(children, {
                x: -80, opacity: 0, stagger: 0.14, duration: 0.9, ease: 'power3.out'
            });
            break;
        case 'scale-up':
            tl.from(children, {
                scale: 0.85, opacity: 0, stagger: 0.12, duration: 1.0, ease: 'power2.out'
            });
            break;
        case 'rotate-in':
            tl.from(children, {
                y: 40, rotation: 3, opacity: 0, stagger: 0.1, duration: 0.9, ease: 'power3.out'
            });
            break;
        case 'stagger-up':
            tl.from(children, {
                y: 60, opacity: 0, stagger: 0.15, duration: 0.8, ease: 'power3.out'
            });
            break;
        case 'clip-reveal':
            tl.from(children, {
                clipPath: 'inset(100% 0 0 0)', opacity: 0, stagger: 0.15, duration: 1.2, ease: 'power4.inOut'
            });
            break;
    }

    ScrollTrigger.create({
        trigger: scrollContainer,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.5,
        onUpdate: (self) => {
            const p = self.progress;
            const fadeRange = 0.05;

            let visibility = 0;
            let animProgress = 0;

            if (p >= enter - fadeRange && p <= enter) {
                visibility = (p - (enter - fadeRange)) / fadeRange;
                animProgress = visibility;
            } else if (p > enter && p < leave) {
                visibility = 1;
                animProgress = 1;
            } else if (p >= leave && p <= leave + fadeRange) {
                visibility = persist ? 1 : 1 - (p - leave) / fadeRange;
                animProgress = 1;
            }

            section.style.opacity = visibility;
            section.style.visibility = visibility > 0 ? 'visible' : 'hidden';

            if (animProgress > 0) {
                tl.progress(Math.min(animProgress, 1));
            }
        }
    });
}

// ========================================
// STATS COUNTER ANIMATION
// ========================================
function initCounters() {
    const statsSection = document.querySelector('.section-stats');
    if (!statsSection) return;

    const sectionEnter = parseFloat(statsSection.dataset.enter) / 100;
    const sectionLeave = parseFloat(statsSection.dataset.leave) / 100;

    // Set initial values to 0
    document.querySelectorAll('.stat-number').forEach(el => {
        const decimals = parseInt(el.dataset.decimals || '0');
        el.textContent = decimals === 0 ? '0' : (0).toFixed(decimals);
    });

    ScrollTrigger.create({
        trigger: scrollContainer,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => {
            const p = self.progress;

            if (p >= sectionEnter && p <= sectionLeave) {
                // Calculate progress within stats section (0 to 1)
                const progress = (p - sectionEnter) / (sectionLeave - sectionEnter);

                document.querySelectorAll('.stat-number').forEach(el => {
                    const target = parseFloat(el.dataset.value);
                    const decimals = parseInt(el.dataset.decimals || '0');
                    // Use easeInOut for smoother counting
                    const easedProgress = progress < 0.5
                        ? 2 * progress * progress
                        : 1 - Math.pow(-2 * progress + 2, 2) / 2;
                    const current = easedProgress * target;
                    el.textContent = decimals === 0
                        ? Math.floor(current)
                        : current.toFixed(decimals);
                });
            } else if (p > sectionLeave) {
                // Ensure final values are set
                document.querySelectorAll('.stat-number').forEach(el => {
                    const target = parseFloat(el.dataset.value);
                    const decimals = parseInt(el.dataset.decimals || '0');
                    el.textContent = decimals === 0 ? target : target.toFixed(decimals);
                });
            } else if (p < sectionEnter) {
                // Reset to 0 when before stats section
                document.querySelectorAll('.stat-number').forEach(el => {
                    const decimals = parseInt(el.dataset.decimals || '0');
                    el.textContent = decimals === 0 ? '0' : (0).toFixed(decimals);
                });
            }
        }
    });
}

// ========================================
// DARK OVERLAY (For Stats Section)
// ========================================
function initDarkOverlay() {
    const statsSection = document.querySelector('.section-stats');
    if (!statsSection) return;

    const enter = parseFloat(statsSection.dataset.enter) / 100;
    const leave = parseFloat(statsSection.dataset.leave) / 100;
    const fadeRange = 0.05;

    ScrollTrigger.create({
        trigger: scrollContainer,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.5,
        onUpdate: (self) => {
            const p = self.progress;
            let opacity = 0;

            if (p >= enter - fadeRange && p <= enter) {
                opacity = (p - (enter - fadeRange)) / fadeRange;
            } else if (p > enter && p < leave) {
                opacity = 0.92;
            } else if (p >= leave && p <= leave + fadeRange) {
                opacity = 0.92 * (1 - (p - leave) / fadeRange);
            }

            darkOverlay.style.opacity = opacity;
        }
    });
}

// ========================================
// HEADER BEHAVIOR
// ========================================
function initHeader() {
    lenis.on('scroll', ({ scroll, direction }) => {
        if (direction === 1 && scroll > 100) {
            siteHeader.classList.add('hidden');
        } else {
            siteHeader.classList.remove('hidden');
        }
    });
}

// ========================================
// HANDLE RESIZE
// ========================================
function handleResize() {
    setupCanvas();
    if (!isLoading) {
        drawFrame(currentFrame);
    }
}

// ========================================
// INITIALIZATION
// ========================================
function init() {
    setupCanvas();
    preloadFrames();
    initScrollVideo();
    initDarkOverlay();
    initCounters();
    initHeader();

    document.querySelectorAll('.scroll-section').forEach(section => {
        setupSectionAnimation(section);
    });

    window.addEventListener('resize', handleResize, { passive: true });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}
