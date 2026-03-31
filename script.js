import { db, doc, setDoc, updateDoc, getDoc, onSnapshot } from "./firebase-config.js";

const sessionRef = doc(db, "loveSession", "main");

// Global variables
let hasMovedToPage2 = false;
let bgStarted = false;
let progress = 0;
let isMerged = false;

// DOM Elements
const bgMusic = document.getElementById("bgMusic");
const crashSound = document.getElementById("crashSound");

/* =========================
   INIT FIREBASE DATA
========================= */
async function initData() {
    try {
        const snap = await getDoc(sessionRef);

        if (!snap.exists()) {
            await setDoc(sessionRef, {
                q1Answer: "",
                q2Answer: "",
                q3Answer: "",
                q1Approved: false,
                q2Approved: false,
                q3Approved: false
            });
        }

        goToPage(1);
        resetQuestionUI();
        updateProgressIndicator();
        createParticles();
    } catch (error) {
        console.error("Firebase init error:", error);
        const statusEl = document.getElementById("approvalStatus");
        if (statusEl) statusEl.innerText = "⚠️ Loading... Please check connection ⚠️";
    }
}

/* =========================
   CREATE PARTICLES
========================= */
function createParticles() {
    const particlesContainer = document.getElementById("particles");
    if (!particlesContainer) return;

    for (let i = 0; i < 50; i++) {
        const particle = document.createElement("div");
        particle.classList.add("particle");
        particle.style.width = Math.random() * 5 + 2 + "px";
        particle.style.height = particle.style.width;
        particle.style.left = Math.random() * 100 + "%";
        particle.style.animationDuration = Math.random() * 10 + 5 + "s";
        particle.style.animationDelay = Math.random() * 5 + "s";
        particle.style.background = `rgba(${100 + Math.random() * 155}, ${100 + Math.random() * 155}, 255, ${Math.random() * 0.5})`;
        particlesContainer.appendChild(particle);
    }
}

/* =========================
   PAGE SWITCH
========================= */
function goToPage(pageNumber) {
    const pages = document.querySelectorAll(".page");
    pages.forEach((page) => {
        page.classList.remove("active");
    });

    const targetPage = document.getElementById(`page${pageNumber}`);
    if (targetPage) {
        targetPage.classList.add("active");

        if (pageNumber === 2) {
            resetLovePage();
        }

        if (pageNumber === 3) {
            createConfetti();
        }
    }
}
window.goToPage = goToPage;

/* =========================
   CREATE CONFETTI
========================= */
function createConfetti() {
    for (let i = 0; i < 100; i++) {
        const confetti = document.createElement("div");
        confetti.style.position = "fixed";
        confetti.style.width = Math.random() * 8 + 4 + "px";
        confetti.style.height = Math.random() * 8 + 4 + "px";
        confetti.style.backgroundColor = `hsl(${Math.random() * 360}, 100%, 60%)`;
        confetti.style.left = Math.random() * 100 + "%";
        confetti.style.top = "-20px";
        confetti.style.pointerEvents = "none";
        confetti.style.zIndex = "999";
        confetti.style.animation = `fall ${Math.random() * 3 + 2}s linear forwards`;
        document.body.appendChild(confetti);

        setTimeout(() => {
            confetti.remove();
        }, 4000);
    }
}

// Add fall animation to style
const style = document.createElement('style');
style.textContent = `
    @keyframes fall {
        0% {
            transform: translateY(0) rotate(0deg);
            opacity: 1;
        }
        100% {
            transform: translateY(100vh) rotate(360deg);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

/* =========================
   QUESTION FLOW
========================= */
function resetQuestionUI() {
    const step1 = document.getElementById("step1");
    const step2 = document.getElementById("step2");
    const step3 = document.getElementById("step3");
    const statusEl = document.getElementById("approvalStatus");

    if (step1) step1.style.display = "block";
    if (step2) step2.style.display = "none";
    if (step3) step3.style.display = "none";
    if (statusEl) statusEl.innerText = "✨ Start with Question 1 💙 ✨";
}

function updateProgressIndicator() {
    getDoc(sessionRef).then((snap) => {
        if (snap.exists()) {
            const data = snap.data();
            const progress1 = document.getElementById("progress1");
            const progress2 = document.getElementById("progress2");
            const progress3 = document.getElementById("progress3");
            const line1 = document.getElementById("line1");
            const line2 = document.getElementById("line2");

            if (data.q1Approved && progress1) progress1.classList.add("completed");
            if (data.q2Approved && progress2) progress2.classList.add("completed");
            if (data.q3Approved && progress3) progress3.classList.add("completed");
            if (data.q1Approved && data.q2Approved && line1) line1.classList.add("completed");
            if (data.q2Approved && data.q3Approved && line2) line2.classList.add("completed");
        }
    });
}

async function submitAnswer(qNo) {
    const input = document.getElementById("q" + qNo);
    if (!input) return;

    const val = input.value.trim();

    if (!val) {
        alert("Type answer 😚");
        return;
    }

    try {
        await setDoc(sessionRef, {
            [`q${qNo}Answer`]: val
        }, { merge: true });

        input.disabled = true;
        const statusEl = document.getElementById("approvalStatus");
        if (statusEl) statusEl.innerText = "⏳ Waiting for admin approval 💙";

        // Show success animation
        input.style.transform = "scale(1.05)";
        setTimeout(() => {
            input.style.transform = "";
        }, 300);
    } catch (error) {
        console.error("Error submitting answer:", error);
        alert("Error submitting. Please try again.");
    }
}
window.submitAnswer = submitAnswer;

/* =========================
   FIREBASE REAL-TIME LISTENER
========================= */
onSnapshot(sessionRef, (docSnap) => {
    if (!docSnap.exists()) return;

    const data = docSnap.data();
    updateProgressIndicator();

    const step1 = document.getElementById("step1");
    const step2 = document.getElementById("step2");
    const step3 = document.getElementById("step3");
    const statusEl = document.getElementById("approvalStatus");

    if (step1 && step2 && step3) {
        if (data.q1Approved) {
            step1.style.display = "none";
            step2.style.display = "block";
            if (statusEl) statusEl.innerText = "✅ Q1 approved! Now answer Question 2 💙";
        }

        if (data.q2Approved) {
            step2.style.display = "none";
            step3.style.display = "block";
            if (statusEl) statusEl.innerText = "✅ Q2 approved! Now answer Question 3 💙";
        }

        if (data.q3Approved && !hasMovedToPage2) {
            hasMovedToPage2 = true;
            if (statusEl) statusEl.innerText = "🎉 All approved! Opening surprise... 💙";
            setTimeout(() => {
                goToPage(2);
            }, 1500);
        }
    }
});

/* =========================
   AUDIO HANDLING
========================= */
function startBGMOnce() {
    if (!bgStarted && bgMusic) {
        bgMusic.volume = 0.3;
        bgMusic.play().catch((e) => {
            console.log("Audio autoplay prevented:", e);
        });
        bgStarted = true;
    }
}

document.addEventListener("click", startBGMOnce);
document.addEventListener("touchstart", startBGMOnce);

/* =========================
   LOVE PAGE LOGIC
========================= */
function resetLovePage() {
    progress = 0;
    isMerged = false;

    const bgName = document.getElementById("bgName");
    const loveInput = document.getElementById("loveInput");
    const leftHeart = document.getElementById("leftHeart");
    const rightHeart = document.getElementById("rightHeart");
    const mergedHeart = document.getElementById("mergedHeart");
    const crashEffect = document.getElementById("crashEffect");
    const typingStatus = document.getElementById("typingStatus");
    const trail = document.getElementById("trail");
    const progressBarFill = document.getElementById("progressBarFill");
    const progressPercent = document.getElementById("progressPercent");

    if (bgName) bgName.classList.remove("show");
    if (loveInput) loveInput.value = "";
    if (progressBarFill) progressBarFill.style.width = "0%";
    if (progressPercent) progressPercent.innerText = "0%";

    if (leftHeart) {
        leftHeart.style.left = "20px";
        leftHeart.style.top = "120px";
        leftHeart.style.opacity = "1";
        leftHeart.style.transform = "scale(1)";
    }

    if (rightHeart) {
        rightHeart.style.right = "20px";
        rightHeart.style.top = "120px";
        rightHeart.style.opacity = "1";
        rightHeart.style.transform = "scale(1)";
    }

    if (mergedHeart) {
        mergedHeart.classList.remove("show");
        mergedHeart.style.opacity = "0";
        mergedHeart.style.transform = "translate(-50%, -50%) scale(0)";
    }

    if (crashEffect) {
        crashEffect.classList.remove("show");
        crashEffect.style.opacity = "0";
    }

    if (typingStatus) {
        typingStatus.innerText = '✨ Keep typing "loveeeee..." until both hearts crash 💙🖤 ✨';
    }

    if (trail) {
        trail.innerHTML = "";
    }
}

// Love input handler
const loveInput = document.getElementById("loveInput");
if (loveInput) {
    loveInput.addEventListener("input", (e) => {
        if (isMerged) return;

        const text = loveInput.value.toLowerCase();
        let usefulCount = 0;
        for (let char of text) {
            if ('love'.includes(char)) {
                usefulCount++;
            }
        }

        const loveWordCount = (text.match(/love/g) || []).length * 3;
        usefulCount += loveWordCount;

        progress = Math.min(usefulCount, 42);

        // Update progress bar
        const progressBarFill = document.getElementById("progressBarFill");
        const progressPercent = document.getElementById("progressPercent");
        if (progressBarFill) {
            const percent = Math.floor((progress / 42) * 100);
            progressBarFill.style.width = percent + "%";
            if (progressPercent) progressPercent.innerText = percent + "%";
        }

        moveHearts(progress);
        createTrail();

        const typingStatus = document.getElementById("typingStatus");
        if (typingStatus) {
            if (progress < 8) {
                typingStatus.innerText = "💙 Aww... keep typing more 😚";
            } else if (progress < 16) {
                typingStatus.innerText = "💙🖤 Hearts are slowly coming closer...";
            } else if (progress < 24) {
                typingStatus.innerText = "💖 Ippo konjam chemistry start aagiduchu 🖤";
            } else if (progress < 34) {
                typingStatus.innerText = "💗 Almost touchinggg 😍";
            } else if (progress < 42) {
                typingStatus.innerText = "💕 Final little love push 💞";
            } else {
                mergeHearts();
            }
        }
    });
}

function moveHearts(step) {
    const leftHeart = document.getElementById("leftHeart");
    const rightHeart = document.getElementById("rightHeart");

    if (!leftHeart || !rightHeart) return;

    const moveDistance = step * 3.8;
    const maxMove = 140;
    const leftPos = Math.min(20 + moveDistance, maxMove);
    const rightPos = Math.min(20 + moveDistance, maxMove);
    const scale = 1 + (step / 150);

    leftHeart.style.left = `${leftPos}px`;
    rightHeart.style.right = `${rightPos}px`;
    leftHeart.style.transform = `scale(${scale})`;
    rightHeart.style.transform = `scale(${scale})`;
}

function createTrail() {
    const trail = document.getElementById("trail");
    const leftHeart = document.getElementById("leftHeart");
    const rightHeart = document.getElementById("rightHeart");
    const loveStage = document.getElementById("loveStage");

    if (!trail || !leftHeart || !rightHeart || !loveStage) return;

    const leftRect = leftHeart.getBoundingClientRect();
    const rightRect = rightHeart.getBoundingClientRect();
    const stageRect = loveStage.getBoundingClientRect();

    const leftTrail = document.createElement("span");
    leftTrail.className = "trail-heart";
    leftTrail.innerText = "💙";
    leftTrail.style.left = `${leftRect.left - stageRect.left + 60}px`;
    leftTrail.style.top = `${leftRect.top - stageRect.top + 60}px`;

    const rightTrail = document.createElement("span");
    rightTrail.className = "trail-heart";
    rightTrail.innerText = "🖤";
    rightTrail.style.left = `${rightRect.left - stageRect.left + 60}px`;
    rightTrail.style.top = `${rightRect.top - stageRect.top + 60}px`;

    trail.appendChild(leftTrail);
    trail.appendChild(rightTrail);

    setTimeout(() => {
        if (leftTrail.parentNode) leftTrail.remove();
        if (rightTrail.parentNode) rightTrail.remove();
    }, 900);
}

function mergeHearts() {
    if (isMerged) return;
    isMerged = true;

    const leftHeart = document.getElementById("leftHeart");
    const rightHeart = document.getElementById("rightHeart");
    const crashEffect = document.getElementById("crashEffect");
    const mergedHeart = document.getElementById("mergedHeart");
    const bgName = document.getElementById("bgName");
    const typingStatus = document.getElementById("typingStatus");
    const progressBarFill = document.getElementById("progressBarFill");
    const progressPercent = document.getElementById("progressPercent");

    if (typingStatus) typingStatus.innerText = "💥 Boommmm! Two hearts became one 💖";
    if (progressBarFill) progressBarFill.style.width = "100%";
    if (progressPercent) progressPercent.innerText = "100% ✨";

    if (leftHeart && rightHeart) {
        leftHeart.style.left = "calc(50% - 100px)";
        rightHeart.style.right = "calc(50% - 100px)";

        setTimeout(() => {
            leftHeart.style.opacity = "0";
            rightHeart.style.opacity = "0";

            if (crashSound) {
                crashSound.currentTime = 0;
                crashSound.volume = 0.7;
                crashSound.play().catch(() => {});
            }

            if (crashEffect) {
                crashEffect.classList.add("show");
            }

            createSparkles();

            setTimeout(() => {
                if (mergedHeart) {
                    mergedHeart.classList.add("show");
                }
                if (bgName) {
                    bgName.classList.add("show");
                }
                if (typingStatus) {
                    typingStatus.innerText = "💖 Tap the new heart to continue, my love! 💖";
                }
            }, 600);
        }, 500);
    }
}

function createSparkles() {
    const sparklesContainer = document.getElementById("sparkles");
    if (!sparklesContainer) return;

    for (let i = 0; i < 80; i++) {
        const sparkle = document.createElement("div");
        sparkle.className = "sparkle";
        sparkle.style.left = Math.random() * 100 + "%";
        sparkle.style.top = Math.random() * 100 + "%";
        sparkle.style.animationDelay = Math.random() * 0.5 + "s";
        sparkle.style.background = `hsl(${Math.random() * 360}, 100%, 60%)`;
        sparklesContainer.appendChild(sparkle);

        setTimeout(() => {
            if (sparkle.parentNode) sparkle.remove();
        }, 1000);
    }
}

// Merged heart click handler
const mergedHeart = document.getElementById("mergedHeart");
if (mergedHeart) {
    mergedHeart.addEventListener("click", () => {
        if (isMerged) {
            const typingStatus = document.getElementById("typingStatus");
            if (typingStatus) typingStatus.innerText = "🎁 Opening your birthday surprise... 🎁";
            setTimeout(() => {
                goToPage(3);
            }, 1000);
        }
    });
}

/* =========================
   PAGE 3 FLIP CARDS
========================= */
function flipCard(card) {
    if (card) {
        card.classList.toggle("flipped");
    }
}
window.flipCard = flipCard;

/* =========================
   POPUP FUNCTIONS
========================= */
function showLovePopup() {
    const popup = document.getElementById("lovePopup");
    if (popup) {
        popup.classList.add("show");

        setTimeout(() => {
            closeLovePopup();
        }, 5000);
    }
}
window.showLovePopup = showLovePopup;

function closeLovePopup() {
    const popup = document.getElementById("lovePopup");
    if (popup) {
        popup.classList.remove("show");
    }
}
window.closeLovePopup = closeLovePopup;

/* =========================
   FLOATING HEARTS
========================= */
function createFloatingHearts() {
    const floatingHearts = document.querySelector(".floating-hearts");
    if (!floatingHearts) return;

    floatingHearts.innerHTML = "";
    const heartEmojis = ["💙", "🖤", "💖", "💘", "💝", "💗", "💓", "💕"];

    for (let i = 0; i < 45; i++) {
        const heart = document.createElement("span");
        heart.innerHTML = heartEmojis[Math.floor(Math.random() * heartEmojis.length)];
        heart.style.left = Math.random() * 100 + "vw";
        heart.style.animationDuration = 7 + Math.random() * 9 + "s";
        heart.style.fontSize = 18 + Math.random() * 30 + "px";
        heart.style.animationDelay = Math.random() * 8 + "s";
        heart.style.opacity = 0.4 + Math.random() * 0.6;
        floatingHearts.appendChild(heart);
    }
}

/* =========================
   CURSOR GLOW EFFECT
========================= */
function initCursorGlow() {
    const cursorGlow = document.querySelector(".cursor-glow");
    if (!cursorGlow) return;

    document.addEventListener("mousemove", (e) => {
        cursorGlow.style.left = e.clientX + "px";
        cursorGlow.style.top = e.clientY + "px";
    });

    document.addEventListener("mouseleave", () => {
        cursorGlow.style.opacity = "0";
    });

    document.addEventListener("mouseenter", () => {
        cursorGlow.style.opacity = "1";
    });
}

/* =========================
   INITIALIZE EVERYTHING
========================= */
document.addEventListener("DOMContentLoaded", () => {
    initData();
    createFloatingHearts();
    initCursorGlow();
});

window.goToPage = goToPage;
window.submitAnswer = submitAnswer;
window.flipCard = flipCard;
window.showLovePopup = showLovePopup;
window.closeLovePopup = closeLovePopup;