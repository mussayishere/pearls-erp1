"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/useAuth";
import Link from "next/link";
import usePageTitle from "@/hooks/usePageTitle";

/* ==========================================
   Reusable Animated Modal Component
   ========================================== */
function Modal({ isOpen, onClose, children }) {
  const { user } = useAuth();   // if not already imported
const router = useRouter();

useEffect(() => {
  if (user) {
    router.replace("/dashboard");   // or router.replace("/") if you prefer
  }
}, [user, router]);
  const overlayRef = useRef(null);

  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-royal-950/70 backdrop-blur-sm animate-fadeIn"
      onClick={(e) => {
        if (e.target === overlayRef.current) onClose();
      }}
    >
      <div className="bg-royal-800/90 backdrop-blur-xl border border-gold-500/20 rounded-3xl shadow-2xl p-8 max-w-md w-full transform animate-scaleIn">
        <div className="flex justify-end">
          <button
            onClick={onClose}
            className="text-gold-400 hover:text-gold-300 transition p-1 rounded-full hover:bg-white/5"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ==========================================
   Main Login Page (with Yeti Avatar)
   ========================================== */
export default function LoginPage() {
usePageTitle("Login");
  const router = useRouter();

  // Basic login states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // UI states
  const [showMoreOptions, setShowMoreOptions] = useState(false);
  const [magicLinkStep, setMagicLinkStep] = useState(false);
  const [magicEmail, setMagicEmail] = useState("");
  const [magicLinkSent, setMagicLinkSent] = useState(false);

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState("");
  const [modalMessage, setModalMessage] = useState("");
  const [modalType, setModalType] = useState("info");

  // Refs for the Yeti animation
  const emailInputRef = useRef(null);
  const passwordInputRef = useRef(null);
  const passwordToggleRef = useRef(null);
  const svgContainerRef = useRef(null);
  // Holds animation action methods set up by the Yeti effect
  const yetiActionsRef = useRef({});

  // Helper to show modal
  const showModal = (title, message, type = "info") => {
    setModalTitle(title);
    setModalMessage(message);
    setModalType(type);
    setModalOpen(true);
  };

  // --- Handlers ---
  const handleEmailLogin = async (e) => {
    e.preventDefault();
    setError("");
    if (!email || !password) {
      setError("Please fill in both fields.");
      return;
    }
    setLoading(true);

    const { error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);
    if (authError) {
      setError(authError.message);
    } else {
      const { data: { user }, error: loginError } = await supabase.auth.signInWithPassword({
  email,
  password,
});

setLoading(false);

if (loginError) {
  setError(loginError.message);
} else {
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    router.push("/dashboard");
  } else {
    const role = profile.role;
    if (role === "director") router.push("/dashboard/director");
    else if (role === "admin") router.push("/dashboard/admin");
    else if (role === "principal") router.push("/dashboard/principal");
    else if (role === "teacher") router.push("/dashboard/teacher");
    else if (role === "student") router.push("/dashboard/student");
    else router.push("/dashboard"); // fallback
  }
}
    }
  };

  const handleMagicLink = async () => {
    setError("");
    if (!magicEmail) {
      setError("Please enter your email.");
      return;
    }

    const { data: exists, error: rpcError } = await supabase
      .rpc("check_email_exists", { email: magicEmail });

    if (rpcError) {
      setError("Something went wrong. Please try again.");
      return;
    }

    if (!exists) {
      showModal(
        "Email Not Found",
        "The email you entered is not registered in our system. If you are a new applicant, please use the admission form.",
        "error"
      );
      return;
    }

    const { error: linkError } = await supabase.auth.signInWithOtp({
      email: magicEmail,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    });

    if (linkError) {
      setError(linkError.message);
    } else {
      setMagicLinkSent(true);
      setError("");
    }
  };

  const handleSocialLogin = async (provider) => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/dashboard` },
    });
    if (error) setError(error.message);
  };

  const handleBackToLogin = () => {
    setMagicLinkStep(false);
    setMagicEmail("");
    setMagicLinkSent(false);
    setError("");
  };

  // Toggle the eye icon: switches input type AND triggers Yeti finger-spread
  const handleTogglePassword = () => {
    setShowPassword((prev) => {
      const next = !prev;
      // Trigger Yeti animation in sync with state change
      if (next) {
        yetiActionsRef.current.spreadFingers?.();
      } else {
        yetiActionsRef.current.closeFingers?.();
      }
      return next;
    });
  };

  /* ============================================================
     Yeti animation initialization
     Loads GSAP + MorphSVGPlugin, then wires up all the animations
     ============================================================ */
  useEffect(() => {
    let cancelled = false;
    const cleanups = [];

    const loadScript = (src) =>
      new Promise((resolve, reject) => {
        // If already on the page, resolve immediately
        const existing = document.querySelector(`script[data-yeti-src="${src}"]`);
        if (existing) {
          if (existing.dataset.loaded === "true") return resolve();
          existing.addEventListener("load", () => resolve());
          existing.addEventListener("error", reject);
          return;
        }
        const s = document.createElement("script");
        s.src = src;
        s.async = false;
        s.dataset.yetiSrc = src;
        s.addEventListener("load", () => {
          s.dataset.loaded = "true";
          resolve();
        });
        s.addEventListener("error", reject);
        document.head.appendChild(s);
      });

    (async () => {
      try {
        await loadScript("https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.2/gsap.min.js");
        await loadScript("https://assets.codepen.io/16327/MorphSVGPlugin3.min.js");

        if (cancelled) return;
        if (!window.gsap || !window.MorphSVGPlugin) return;

        const gsap = window.gsap;
        gsap.registerPlugin(window.MorphSVGPlugin);

        // Resolve DOM nodes
        const mySVG = svgContainerRef.current;
        if (!mySVG) return;

        const $ = (sel) => mySVG.querySelector(sel);

        const twoFingers = $(".twoFingers");
        const armL = $(".armL");
        const armR = $(".armR");
        const eyeL = $(".eyeL");
        const eyeR = $(".eyeR");
        const nose = $(".nose");
        const mouth = $(".mouth");
        const mouthBG = $(".mouthBG");
        const mouthSmallBG = $(".mouthSmallBG");
        const mouthMediumBG = $(".mouthMediumBG");
        const mouthLargeBG = $(".mouthLargeBG");
        const mouthMaskPath = $("#mouthMaskPath");
        const mouthOutline = $(".mouthOutline");
        const tooth = $(".tooth");
        const tongue = $(".tongue");
        const chin = $(".chin");
        const face = $(".face");
        const eyebrow = $(".eyebrow");
        const outerEarL = $(".earL .outerEar");
        const outerEarR = $(".earR .outerEar");
        const earHairL = $(".earL .earHair");
        const earHairR = $(".earR .earHair");
        const hair = $(".hair");
        const bodyBG = $(".bodyBGnormal");
        const bodyBGchanged = $(".bodyBGchanged");

        const emailEl = emailInputRef.current;
        const passwordEl = passwordInputRef.current;
        const toggleEl = passwordToggleRef.current;

        if (!emailEl || !passwordEl || !toggleEl) return;

        let activeElement = null;
        let curEmailIndex;
        let screenCenter, svgCoords, emailCoords, emailScrollMax;
        let dFromC;
        let mouthStatus = "small";
        let blinking;
        let eyeScale = 1;
        let eyesCovered = false;
        let showPasswordClicked = false;
        let eyeLCoords, eyeRCoords, noseCoords, mouthCoords;

        const getRandomInt = (max) => Math.floor(Math.random() * Math.floor(max));
        const getAngle = (x1, y1, x2, y2) => Math.atan2(y1 - y2, x1 - x2);

        const getPosition = (el) => {
          let xPos = 0, yPos = 0;
          while (el) {
            if (el.tagName === "BODY") {
              const xScroll = el.scrollLeft || document.documentElement.scrollLeft;
              const yScroll = el.scrollTop || document.documentElement.scrollTop;
              xPos += el.offsetLeft - xScroll + el.clientLeft;
              yPos += el.offsetTop - yScroll + el.clientTop;
            } else {
              xPos += el.offsetLeft - el.scrollLeft + el.clientLeft;
              yPos += el.offsetTop - el.scrollTop + el.clientTop;
            }
            el = el.offsetParent;
          }
          return { x: xPos, y: yPos };
        };

        const isMobileDevice = () => {
          let check = false;
          (function (a) {
            if (
              /(android|bb\d+|meego).+mobile|avantgo|bada\/|blackberry|blazer|compal|elaine|fennec|hiptop|iemobile|ip(hone|od)|iris|kindle|lge |maemo|midp|mmp|mobile.+firefox|netfront|opera m(ob|in)i|palm( os)?|phone|p(ixi|re)\/|plucker|pocket|psp|series(4|6)0|symbian|treo|up\.(browser|link)|vodafone|wap|windows ce|xda|xiino|android|ipad|playbook|silk/i.test(a)
            )
              check = true;
          })(navigator.userAgent || navigator.vendor || window.opera);
          return check;
        };

        const calculateFaceMove = () => {
          const carPos = emailEl.selectionEnd ?? emailEl.value.length;
          const div = document.createElement("div");
          const span = document.createElement("span");
          const copyStyle = getComputedStyle(emailEl);
          let caretCoords = {};

          [].forEach.call(copyStyle, (prop) => {
            div.style[prop] = copyStyle[prop];
          });
          div.style.position = "absolute";
          document.body.appendChild(div);
          div.textContent = emailEl.value.substr(0, carPos);
          span.textContent = emailEl.value.substr(carPos) || ".";
          div.appendChild(span);

          let eyeLAngle, eyeRAngle, noseAngle, mouthAngle;

          if (emailEl.scrollWidth <= emailScrollMax) {
            caretCoords = getPosition(span);
            dFromC = screenCenter - (caretCoords.x + emailCoords.x);
            eyeLAngle = getAngle(eyeLCoords.x, eyeLCoords.y, emailCoords.x + caretCoords.x, emailCoords.y + 25);
            eyeRAngle = getAngle(eyeRCoords.x, eyeRCoords.y, emailCoords.x + caretCoords.x, emailCoords.y + 25);
            noseAngle = getAngle(noseCoords.x, noseCoords.y, emailCoords.x + caretCoords.x, emailCoords.y + 25);
            mouthAngle = getAngle(mouthCoords.x, mouthCoords.y, emailCoords.x + caretCoords.x, emailCoords.y + 25);
          } else {
            eyeLAngle = getAngle(eyeLCoords.x, eyeLCoords.y, emailCoords.x + emailScrollMax, emailCoords.y + 25);
            eyeRAngle = getAngle(eyeRCoords.x, eyeRCoords.y, emailCoords.x + emailScrollMax, emailCoords.y + 25);
            noseAngle = getAngle(noseCoords.x, noseCoords.y, emailCoords.x + emailScrollMax, emailCoords.y + 25);
            mouthAngle = getAngle(mouthCoords.x, mouthCoords.y, emailCoords.x + emailScrollMax, emailCoords.y + 25);
          }

          const eyeLX = Math.cos(eyeLAngle) * 20;
          const eyeLY = Math.sin(eyeLAngle) * 10;
          const eyeRX = Math.cos(eyeRAngle) * 20;
          const eyeRY = Math.sin(eyeRAngle) * 10;
          const noseX = Math.cos(noseAngle) * 23;
          const noseY = Math.sin(noseAngle) * 10;
          const mouthX = Math.cos(mouthAngle) * 23;
          const mouthY = Math.sin(mouthAngle) * 10;
          const mouthR = Math.cos(mouthAngle) * 6;
          const chinX = mouthX * 0.8;
          const chinY = mouthY * 0.5;
          let chinS = 1 - ((dFromC * 0.15) / 100);
          const chinMin = 0.5;
          if (chinS > 1) {
            chinS = 1 - (chinS - 1);
            if (chinS < chinMin) chinS = chinMin;
          }
          const faceX = mouthX * 0.3;
          const faceY = mouthY * 0.4;
          const faceSkew = Math.cos(mouthAngle) * 5;
          const eyebrowSkew = Math.cos(mouthAngle) * 25;
          const outerEarX = Math.cos(mouthAngle) * 4;
          const outerEarY = Math.cos(mouthAngle) * 5;
          const hairX = Math.cos(mouthAngle) * 6;
          const hairS = 1.2;

          gsap.to(eyeL, { duration: 1, x: -eyeLX, y: -eyeLY, ease: "expo.out" });
          gsap.to(eyeR, { duration: 1, x: -eyeRX, y: -eyeRY, ease: "expo.out" });
          gsap.to(nose, { duration: 1, x: -noseX, y: -noseY, rotation: mouthR, transformOrigin: "center center", ease: "expo.out" });
          gsap.to(mouth, { duration: 1, x: -mouthX, y: -mouthY, rotation: mouthR, transformOrigin: "center center", ease: "expo.out" });
          gsap.to(chin, { duration: 1, x: -chinX, y: -chinY, scaleY: chinS, ease: "expo.out" });
          gsap.to(face, { duration: 1, x: -faceX, y: -faceY, skewX: -faceSkew, transformOrigin: "center top", ease: "expo.out" });
          gsap.to(eyebrow, { duration: 1, x: -faceX, y: -faceY, skewX: -eyebrowSkew, transformOrigin: "center top", ease: "expo.out" });
          gsap.to(outerEarL, { duration: 1, x: outerEarX, y: -outerEarY, ease: "expo.out" });
          gsap.to(outerEarR, { duration: 1, x: outerEarX, y: outerEarY, ease: "expo.out" });
          gsap.to(earHairL, { duration: 1, x: -outerEarX, y: -outerEarY, ease: "expo.out" });
          gsap.to(earHairR, { duration: 1, x: -outerEarX, y: outerEarY, ease: "expo.out" });
          gsap.to(hair, { duration: 1, x: hairX, scaleY: hairS, transformOrigin: "center bottom", ease: "expo.out" });

          document.body.removeChild(div);
        };

        const onEmailInput = () => {
          calculateFaceMove();
          const value = emailEl.value;
          curEmailIndex = value.length;

          if (curEmailIndex > 0) {
            if (mouthStatus === "small") {
              mouthStatus = "medium";
              gsap.to([mouthBG, mouthOutline, mouthMaskPath], {
              duration: 1,
              morphSVG: { shape: mouthMediumBG, shapeIndex: 8 },
              ease: "expo.out",
              });
              gsap.to(tooth, { duration: 1, x: 0, y: 0, ease: "expo.out" });
              gsap.to(tongue, { duration: 1, x: 0, y: 1, ease: "expo.out" });
              gsap.to([eyeL, eyeR], { duration: 1, scaleX: 0.85, scaleY: 0.85, ease: "expo.out" });
              eyeScale = 0.85;
            }
            if (value.includes("@")) {
              mouthStatus = "large";
              gsap.to([mouthBG, mouthOutline, mouthMaskPath], { duration: 1, morphSVG: mouthLargeBG, ease: "expo.out" });
              gsap.to(tooth, { duration: 1, x: 3, y: -2, ease: "expo.out" });
              gsap.to(tongue, { duration: 1, y: 2, ease: "expo.out" });
              gsap.to([eyeL, eyeR], { duration: 1, scaleX: 0.65, scaleY: 0.65, ease: "expo.out", transformOrigin: "center center" });
              eyeScale = 0.65;
            } else {
              mouthStatus = "medium";
              gsap.to([mouthBG, mouthOutline, mouthMaskPath], { duration: 1, morphSVG: mouthMediumBG, ease: "expo.out" });
              gsap.to(tooth, { duration: 1, x: 0, y: 0, ease: "expo.out" });
              gsap.to(tongue, { duration: 1, x: 0, y: 1, ease: "expo.out" });
              gsap.to([eyeL, eyeR], { duration: 1, scaleX: 0.85, scaleY: 0.85, ease: "expo.out" });
              eyeScale = 0.85;
            }
          } else {
            mouthStatus = "small";
            gsap.to([mouthBG, mouthOutline, mouthMaskPath], {
            duration: 1,
            morphSVG: { shape: mouthSmallBG, shapeIndex: 9 },
            ease: "expo.out",
            });
            gsap.to(tooth, { duration: 1, x: 0, y: 0, ease: "expo.out" });
            gsap.to(tongue, { duration: 1, y: 0, ease: "expo.out" });
            gsap.to([eyeL, eyeR], { duration: 1, scaleX: 1, scaleY: 1, ease: "expo.out" });
            eyeScale = 1;
          }
        };

        const resetFace = () => {
          gsap.to([eyeL, eyeR], { duration: 1, x: 0, y: 0, ease: "expo.out" });
          gsap.to(nose, { duration: 1, x: 0, y: 0, scaleX: 1, scaleY: 1, ease: "expo.out" });
          gsap.to(mouth, { duration: 1, x: 0, y: 0, rotation: 0, ease: "expo.out" });
          gsap.to(chin, { duration: 1, x: 0, y: 0, scaleY: 1, ease: "expo.out" });
          gsap.to([face, eyebrow], { duration: 1, x: 0, y: 0, skewX: 0, ease: "expo.out" });
          gsap.to([outerEarL, outerEarR, earHairL, earHairR, hair], { duration: 1, x: 0, y: 0, scaleY: 1, ease: "expo.out" });
        };

        const coverEyes = () => {
          gsap.killTweensOf([armL, armR]);
          gsap.set([armL, armR], { visibility: "visible" });
          gsap.to(armL, { duration: 0.45, x: -93, y: 10, rotation: 0, ease: "quad.out" });
          gsap.to(armR, { duration: 0.45, x: -93, y: 10, rotation: 0, ease: "quad.out", delay: 0.1 });
          gsap.to(bodyBG, { duration: 0.45, morphSVG: bodyBGchanged, ease: "quad.out" });
          eyesCovered = true;
        };

        const uncoverEyes = () => {
          gsap.killTweensOf([armL, armR]);
          gsap.to(armL, { duration: 1.35, y: 220, ease: "quad.out" });
          gsap.to(armL, { duration: 1.35, rotation: 105, ease: "quad.out", delay: 0.1 });
          gsap.to(armR, { duration: 1.35, y: 220, ease: "quad.out" });
          gsap.to(armR, {
            duration: 1.35,
            rotation: -105,
            ease: "quad.out",
            delay: 0.1,
            onComplete: () => {
              gsap.set([armL, armR], { visibility: "hidden" });
            },
          });
          gsap.to(bodyBG, { duration: 0.45, morphSVG: bodyBG, ease: "quad.out" });
          eyesCovered = false;
        };

        const spreadFingers = () => {
          gsap.to(twoFingers, { duration: 0.35, transformOrigin: "bottom left", rotation: 30, x: -9, y: -2, ease: "power2.inOut" });
        };

        const closeFingers = () => {
          gsap.to(twoFingers, { duration: 0.35, transformOrigin: "bottom left", rotation: 0, x: 0, y: 0, ease: "power2.inOut" });
        };

        // Expose actions to React (for the eye-icon toggle button)
        yetiActionsRef.current.spreadFingers = spreadFingers;
        yetiActionsRef.current.closeFingers = closeFingers;
        yetiActionsRef.current.coverEyes = coverEyes;
        yetiActionsRef.current.uncoverEyes = uncoverEyes;

        const startBlinking = (delay) => {
          delay = delay ? getRandomInt(delay) : 1;
          blinking = gsap.to([eyeL, eyeR], {
            duration: 0.1,
            delay,
            scaleY: 0,
            yoyo: true,
            repeat: 1,
            transformOrigin: "center center",
            onComplete: () => startBlinking(12),
          });
        };

        // === Event handlers (mirroring the original logic) ===
        const onEmailFocus = (e) => {
          activeElement = "email";
          onEmailInput();
        };
        const onEmailBlur = (e) => {
          activeElement = null;
          setTimeout(() => {
            if (activeElement !== "email") resetFace();
          }, 100);
        };
        const onPasswordFocus = () => {
          activeElement = "password";
          if (!eyesCovered) coverEyes();
        };
        const onPasswordBlur = () => {
          activeElement = null;
          setTimeout(() => {
            if (activeElement !== "toggle" && activeElement !== "password") {
              uncoverEyes();
            }
          }, 100);
        };
        const onToggleFocus = () => {
          activeElement = "toggle";
          if (!eyesCovered) coverEyes();
        };
        const onToggleBlur = () => {
          activeElement = null;
          if (!showPasswordClicked) {
            setTimeout(() => {
              if (activeElement !== "password" && activeElement !== "toggle") {
                uncoverEyes();
              }
            }, 100);
          }
        };
        const onToggleMouseDown = () => { showPasswordClicked = true; };
        const onToggleMouseUp = () => { showPasswordClicked = false; };

        // Wire up listeners
        emailEl.addEventListener("focus", onEmailFocus);
        emailEl.addEventListener("blur", onEmailBlur);
        emailEl.addEventListener("input", onEmailInput);
        passwordEl.addEventListener("focus", onPasswordFocus);
        passwordEl.addEventListener("blur", onPasswordBlur);
        toggleEl.addEventListener("focus", onToggleFocus);
        toggleEl.addEventListener("blur", onToggleBlur);
        toggleEl.addEventListener("mousedown", onToggleMouseDown);
        toggleEl.addEventListener("mouseup", onToggleMouseUp);

        // Initial measurements
        svgCoords = getPosition(mySVG);
        emailCoords = getPosition(emailEl);
        screenCenter = svgCoords.x + mySVG.offsetWidth / 2;
        eyeLCoords = { x: svgCoords.x + 84, y: svgCoords.y + 76 };
        eyeRCoords = { x: svgCoords.x + 113, y: svgCoords.y + 76 };
        noseCoords = { x: svgCoords.x + 97, y: svgCoords.y + 81 };
        mouthCoords = { x: svgCoords.x + 100, y: svgCoords.y + 100 };

        // Initial arm positions (off-screen, ready to slide up)
        gsap.set(armL, { x: -93, y: 220, rotation: 105, transformOrigin: "top left" });
        gsap.set(armR, { x: -93, y: 220, rotation: -105, transformOrigin: "top right" });
        gsap.set(mouth, { transformOrigin: "center center" });

        startBlinking(5);

        emailScrollMax = emailEl.scrollWidth;

        if (isMobileDevice()) {
          // On mobile, password is shown by default; spread the fingers
          gsap.set(twoFingers, { transformOrigin: "bottom left", rotation: 30, x: -9, y: -2 });
        }

        // Recompute positions on resize
        const onResize = () => {
          svgCoords = getPosition(mySVG);
          emailCoords = getPosition(emailEl);
          screenCenter = svgCoords.x + mySVG.offsetWidth / 2;
          eyeLCoords = { x: svgCoords.x + 84, y: svgCoords.y + 76 };
          eyeRCoords = { x: svgCoords.x + 113, y: svgCoords.y + 76 };
          noseCoords = { x: svgCoords.x + 97, y: svgCoords.y + 81 };
          mouthCoords = { x: svgCoords.x + 100, y: svgCoords.y + 100 };
          emailScrollMax = emailEl.scrollWidth;
        };
        window.addEventListener("resize", onResize);

        // Register cleanups
        cleanups.push(() => {
          emailEl.removeEventListener("focus", onEmailFocus);
          emailEl.removeEventListener("blur", onEmailBlur);
          emailEl.removeEventListener("input", onEmailInput);
          passwordEl.removeEventListener("focus", onPasswordFocus);
          passwordEl.removeEventListener("blur", onPasswordBlur);
          toggleEl.removeEventListener("focus", onToggleFocus);
          toggleEl.removeEventListener("blur", onToggleBlur);
          toggleEl.removeEventListener("mousedown", onToggleMouseDown);
          toggleEl.removeEventListener("mouseup", onToggleMouseUp);
          window.removeEventListener("resize", onResize);
          if (blinking) blinking.kill();
        });
      } catch (err) {
        console.warn("Yeti animation failed to initialize:", err);
      }
    })();

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
    };
  }, []);

  /* --------------------------------------------------
     Render
     -------------------------------------------------- */
  return (
    <>
      <main className="min-h-screen flex items-center justify-center px-4 py-20 bg-[radial-gradient(ellipse_at_top,rgba(30,58,138,0.3),transparent_60%)] bg-royal-950">
        <div className="w-full max-w-md bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 md:p-10 shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
        {/* --- Close (X) button --- */}
<Link
  href="/"
  className="absolute top-6 right-6 z-20 text-gold-400 hover:text-gold-300 transition p-2 rounded-full hover:bg-white/5"
  aria-label="Close and go back to home"
>
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
</Link>
          {/* Compact logo */}
          <div className="text-center mb-4">
            <img
              src="/logos/pearls.png"
              alt="Pearls Education City"
              className="h-10 mx-auto mb-2 drop-shadow-[0_0_20px_rgba(212,175,55,0.3)]"
            />
            <h1 className="gold-text text-2xl font-bold font-[family-name:var(--font-display)]">
              Welcome Back
            </h1>
          </div>

          {/* ===== Yeti Avatar ===== */}
          {!magicLinkStep && (
            <div className="yetiSvgContainer" ref={svgContainerRef}>
              <div>
                <svg
                  className="mySVG"
                  xmlns="http://www.w3.org/2000/svg"
                  xmlnsXlink="http://www.w3.org/1999/xlink"
                  viewBox="0 0 200 200"
                >
                  <defs>
                    <circle id="armMaskPath" cx="100" cy="100" r="100" />
                  </defs>
                  <clipPath id="armMask">
                    <use xlinkHref="#armMaskPath" overflow="visible" />
                  </clipPath>
                  <circle cx="100" cy="100" r="100" fill="#050816" />
                  <g className="body">
                    <path className="bodyBGchanged" style={{ display: "none" }} fill="#FFFFFF"
                      d="M200,122h-35h-14.9V72c0-27.6-22.4-50-50-50s-50,22.4-50,50v50H35.8H0l0,91h200L200,122z" />
                    <path className="bodyBGnormal" stroke="#3A5E77" strokeWidth="2.5" strokeLinecap="round"
                      strokeLinejoin="round" fill="#FFFFFF"
                      d="M200,158.5c0-20.2-14.8-36.5-35-36.5h-14.9V72.8c0-27.4-21.7-50.4-49.1-50.8c-28-0.5-50.9,22.1-50.9,50v50 H35.8C16,122,0,138,0,157.8L0,213h200L200,158.5z" />
                    <path fill="#DDF1FA"
                      d="M100,156.4c-22.9,0-43,11.1-54.1,27.7c15.6,10,34.2,15.9,54.1,15.9s38.5-5.8,54.1-15.9 C143,167.5,122.9,156.4,100,156.4z" />
                  </g>
                  <g className="earL">
                    <g className="outerEar" fill="#ddf1fa" stroke="#3a5e77" strokeWidth="2.5">
                      <circle cx="47" cy="83" r="11.5" />
                      <path d="M46.3 78.9c-2.3 0-4.1 1.9-4.1 4.1 0 2.3 1.9 4.1 4.1 4.1" strokeLinecap="round" strokeLinejoin="round" />
                    </g>
                    <g className="earHair">
                      <rect x="51" y="64" fill="#FFFFFF" width="15" height="35" />
                      <path
                        d="M53.4 62.8C48.5 67.4 45 72.2 42.8 77c3.4-.1 6.8-.1 10.1.1-4 3.7-6.8 7.6-8.2 11.6 2.1 0 4.2 0 6.3.2-2.6 4.1-3.8 8.3-3.7 12.5 1.2-.7 3.4-1.4 5.2-1.9"
                        fill="#fff" stroke="#3a5e77" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    </g>
                  </g>
                  <g className="earR">
                    <g className="outerEar">
                      <circle fill="#DDF1FA" stroke="#3A5E77" strokeWidth="2.5" cx="153" cy="83" r="11.5" />
                      <path fill="#DDF1FA" stroke="#3A5E77" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                        d="M153.7,78.9 c2.3,0,4.1,1.9,4.1,4.1c0,2.3-1.9,4.1-4.1,4.1" />
                    </g>
                    <g className="earHair">
                      <rect x="134" y="64" fill="#FFFFFF" width="15" height="35" />
                      <path fill="#FFFFFF" stroke="#3A5E77" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                        d="M146.6,62.8 c4.9,4.6,8.4,9.4,10.6,14.2c-3.4-0.1-6.8-0.1-10.1,0.1c4,3.7,6.8,7.6,8.2,11.6c-2.1,0-4.2,0-6.3,0.2c2.6,4.1,3.8,8.3,3.7,12.5 c-1.2-0.7-3.4-1.4-5.2-1.9" />
                    </g>
                  </g>
                  <path className="chin"
                    d="M84.1 121.6c2.7 2.9 6.1 5.4 9.8 7.5l.9-4.5c2.9 2.5 6.3 4.8 10.2 6.5 0-1.9-.1-3.9-.2-5.8 3 1.2 6.2 2 9.7 2.5-.3-2.1-.7-4.1-1.2-6.1"
                    fill="none" stroke="#3a5e77" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  <path className="face" fill="#DDF1FA"
                    d="M134.5,46v35.5c0,21.815-15.446,39.5-34.5,39.5s-34.5-17.685-34.5-39.5V46" />
                  <path className="hair" fill="#FFFFFF" stroke="#3A5E77" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                    d="M81.457,27.929 c1.755-4.084,5.51-8.262,11.253-11.77c0.979,2.565,1.883,5.14,2.712,7.723c3.162-4.265,8.626-8.27,16.272-11.235 c-0.737,3.293-1.588,6.573-2.554,9.837c4.857-2.116,11.049-3.64,18.428-4.156c-2.403,3.23-5.021,6.391-7.852,9.474" />
                  <g className="eyebrow">
                    <path fill="#FFFFFF"
                      d="M138.142,55.064c-4.93,1.259-9.874,2.118-14.787,2.599c-0.336,3.341-0.776,6.689-1.322,10.037 c-4.569-1.465-8.909-3.222-12.996-5.226c-0.98,3.075-2.07,6.137-3.267,9.179c-5.514-3.067-10.559-6.545-15.097-10.329 c-1.806,2.889-3.745,5.73-5.816,8.515c-7.916-4.124-15.053-9.114-21.296-14.738l1.107-11.768h73.475V55.064z" />
                    <path fill="#FFFFFF" stroke="#3A5E77" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                      d="M63.56,55.102 c6.243,5.624,13.38,10.614,21.296,14.738c2.071-2.785,4.01-5.626,5.816-8.515c4.537,3.785,9.583,7.263,15.097,10.329 c1.197-3.043,2.287-6.104,3.267-9.179c4.087,2.004,8.427,3.761,12.996,5.226c0.545-3.348,0.986-6.696,1.322-10.037 c4.913-0.481,9.857-1.34,14.787-2.599" />
                  </g>
                  <g className="eyeL">
                    <circle cx="85.5" cy="78.5" r="3.5" fill="#3a5e77" />
                    <circle cx="84" cy="76" r="1" fill="#fff" />
                  </g>
                  <g className="eyeR">
                    <circle cx="114.5" cy="78.5" r="3.5" fill="#3a5e77" />
                    <circle cx="113" cy="76" r="1" fill="#fff" />
                  </g>
                  <g className="mouth">
                    <path className="mouthBG" fill="#617E92"
                      d="M100.2,101c-0.4,0-1.4,0-1.8,0c-2.7-0.3-5.3-1.1-8-2.5c-0.7-0.3-0.9-1.2-0.6-1.8 c0.2-0.5,0.7-0.7,1.2-0.7c0.2,0,0.5,0.1,0.6,0.2c3,1.5,5.8,2.3,8.6,2.3s5.7-0.7,8.6-2.3c0.2-0.1,0.4-0.2,0.6-0.2 c0.5,0,1,0.3,1.2,0.7c0.4,0.7,0.1,1.5-0.6,1.9c-2.6,1.4-5.3,2.2-7.9,2.5C101.7,101,100.5,101,100.2,101z" />
                    <path style={{ display: "none" }} className="mouthSmallBG" fill="#617E92"
                      d="M100.2,101c-0.4,0-1.4,0-1.8,0c-2.7-0.3-5.3-1.1-8-2.5c-0.7-0.3-0.9-1.2-0.6-1.8 c0.2-0.5,0.7-0.7,1.2-0.7c0.2,0,0.5,0.1,0.6,0.2c3,1.5,5.8,2.3,8.6,2.3s5.7-0.7,8.6-2.3c0.2-0.1,0.4-0.2,0.6-0.2 c0.5,0,1,0.3,1.2,0.7c0.4,0.7,0.1,1.5-0.6,1.9c-2.6,1.4-5.3,2.2-7.9,2.5C101.7,101,100.5,101,100.2,101z" />
                    <path style={{ display: "none" }} className="mouthMediumBG"
                      d="M95,104.2c-4.5,0-8.2-3.7-8.2-8.2v-2c0-1.2,1-2.2,2.2-2.2h22c1.2,0,2.2,1,2.2,2.2v2 c0,4.5-3.7,8.2-8.2,8.2H95z" />
                    <path style={{ display: "none" }} className="mouthLargeBG"
                      d="M100 110.2c-9 0-16.2-7.3-16.2-16.2 0-2.3 1.9-4.2 4.2-4.2h24c2.3 0 4.2 1.9 4.2 4.2 0 9-7.2 16.2-16.2 16.2z"
                      fill="#617e92" stroke="#3a5e77" strokeLinejoin="round" strokeWidth="2.5" />
                    <defs>
                      <path id="mouthMaskPath"
                        d="M100.2,101c-0.4,0-1.4,0-1.8,0c-2.7-0.3-5.3-1.1-8-2.5c-0.7-0.3-0.9-1.2-0.6-1.8 c0.2-0.5,0.7-0.7,1.2-0.7c0.2,0,0.5,0.1,0.6,0.2c3,1.5,5.8,2.3,8.6,2.3s5.7-0.7,8.6-2.3c0.2-0.1,0.4-0.2,0.6-0.2 c0.5,0,1,0.3,1.2,0.7c0.4,0.7,0.1,1.5-0.6,1.9c-2.6,1.4-5.3,2.2-7.9,2.5C101.7,101,100.5,101,100.2,101z" />
                    </defs>
                    <clipPath id="mouthMask">
                      <use xlinkHref="#mouthMaskPath" overflow="visible" />
                    </clipPath>
                    <g clipPath="url(#mouthMask)">
                      <g className="tongue">
                        <circle cx="100" cy="107" r="8" fill="#cc4a6c" />
                        <ellipse className="tongueHighlight" cx="100" cy="100.5" rx="3" ry="1.5" opacity=".1" fill="#fff" />
                      </g>
                    </g>
                    <path clipPath="url(#mouthMask)" className="tooth" style={{ fill: "#FFFFFF" }}
                      d="M106,97h-4c-1.1,0-2-0.9-2-2v-2h8v2C108,96.1,107.1,97,106,97z" />
                    <path className="mouthOutline" fill="none" stroke="#3A5E77" strokeWidth="2.5" strokeLinejoin="round"
                      d="M100.2,101c-0.4,0-1.4,0-1.8,0c-2.7-0.3-5.3-1.1-8-2.5c-0.7-0.3-0.9-1.2-0.6-1.8 c0.2-0.5,0.7-0.7,1.2-0.7c0.2,0,0.5,0.1,0.6,0.2c3,1.5,5.8,2.3,8.6,2.3s5.7-0.7,8.6-2.3c0.2-0.1,0.4-0.2,0.6-0.2 c0.5,0,1,0.3,1.2,0.7c0.4,0.7,0.1,1.5-0.6,1.9c-2.6,1.4-5.3,2.2-7.9,2.5C101.7,101,100.5,101,100.2,101z" />
                  </g>
                  <path className="nose"
                    d="M97.7 79.9h4.7c1.9 0 3 2.2 1.9 3.7l-2.3 3.3c-.9 1.3-2.9 1.3-3.8 0l-2.3-3.3c-1.3-1.6-.2-3.7 1.8-3.7z"
                    fill="#3a5e77" />
                  <g className="arms" clipPath="url(#armMask)">
                    <g className="armL" style={{ visibility: "hidden" }}>
                      <polygon fill="#DDF1FA" stroke="#3A5E77" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"
                        points="121.3,98.4 111,59.7 149.8,49.3 169.8,85.4" />
                      <path fill="#DDF1FA" stroke="#3A5E77" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"
                        d="M134.4,53.5l19.3-5.2c2.7-0.7,5.4,0.9,6.1,3.5v0c0.7,2.7-0.9,5.4-3.5,6.1l-10.3,2.8" />
                      <path fill="#DDF1FA" stroke="#3A5E77" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"
                        d="M150.9,59.4l26-7c2.7-0.7,5.4,0.9,6.1,3.5v0c0.7,2.7-0.9,5.4-3.5,6.1l-21.3,5.7" />
                      <g className="twoFingers">
                        <path fill="#DDF1FA" stroke="#3A5E77" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"
                          d="M158.3,67.8l23.1-6.2c2.7-0.7,5.4,0.9,6.1,3.5v0c0.7,2.7-0.9,5.4-3.5,6.1l-23.1,6.2" />
                        <path fill="#A9DDF3" d="M180.1,65l2.2-0.6c1.1-0.3,2.2,0.3,2.4,1.4v0c0.3,1.1-0.3,2.2-1.4,2.4l-2.2,0.6L180.1,65z" />
                        <path fill="#DDF1FA" stroke="#3A5E77" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10"
                          d="M160.8,77.5l19.4-5.2c2.7-0.7,5.4,0.9,6.1,3.5v0c0.7,2.7-0.9,5.4-3.5,6.1l-18.3,4.9" />
                        <path fill="#A9DDF3" d="M178.8,75.7l2.2-0.6c1.1-0.3,2.2,0.3,2.4,1.4v0c0.3,1.1-0.3,2.2-1.4,2.4l-2.2,0.6L178.8,75.7z" />
                      </g>
                      <path fill="#A9DDF3" d="M175.5,55.9l2.2-0.6c1.1-0.3,2.2,0.3,2.4,1.4v0c0.3,1.1-0.3,2.2-1.4,2.4l-2.2,0.6L175.5,55.9z" />
                      <path fill="#A9DDF3" d="M152.1,50.4l2.2-0.6c1.1-0.3,2.2,0.3,2.4,1.4v0c0.3,1.1-0.3,2.2-1.4,2.4l-2.2,0.6L152.1,50.4z" />
                      <path fill="#FFFFFF" stroke="#3A5E77" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                        d="M123.5,97.8 c-41.4,14.9-84.1,30.7-108.2,35.5L1.2,81c33.5-9.9,71.9-16.5,111.9-21.8" />
                      <path fill="#FFFFFF" stroke="#3A5E77" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                        d="M108.5,60.4 c7.7-5.3,14.3-8.4,22.8-13.2c-2.4,5.3-4.7,10.3-6.7,15.1c4.3,0.3,8.4,0.7,12.3,1.3c-4.2,5-8.1,9.6-11.5,13.9 c3.1,1.1,6,2.4,8.7,3.8c-1.4,2.9-2.7,5.8-3.9,8.5c2.5,3.5,4.6,7.2,6.3,11c-4.9-0.8-9-0.7-16.2-2.7" />
                      <path fill="#FFFFFF" stroke="#3A5E77" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                        d="M94.5,103.8 c-0.6,4-3.8,8.9-9.4,14.7c-2.6-1.8-5-3.7-7.2-5.7c-2.5,4.1-6.6,8.8-12.2,14c-1.9-2.2-3.4-4.5-4.5-6.9c-4.4,3.3-9.5,6.9-15.4,10.8 c-0.2-3.4,0.1-7.1,1.1-10.9" />
                      <path fill="#FFFFFF" stroke="#3A5E77" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                        d="M97.5,63.9 c-1.7-2.4-5.9-4.1-12.4-5.2c-0.9,2.2-1.8,4.3-2.5,6.5c-3.8-1.8-9.4-3.1-17-3.8c0.5,2.3,1.2,4.5,1.9,6.8c-5-0.6-11.2-0.9-18.4-1 c2,2.9,0.9,3.5,3.9,6.2" />
                    </g>
                    <g className="armR" style={{ visibility: "hidden" }}>
                      <path fill="#ddf1fa" stroke="#3a5e77" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10" strokeWidth="2.5"
                        d="M265.4 97.3l10.4-38.6-38.9-10.5-20 36.1z" />
                      <path fill="#ddf1fa" stroke="#3a5e77" strokeLinecap="round" strokeLinejoin="round" strokeMiterlimit="10" strokeWidth="2.5"
                        d="M252.4 52.4L233 47.2c-2.7-.7-5.4.9-6.1 3.5-.7 2.7.9 5.4 3.5 6.1l10.3 2.8M226 76.4l-19.4-5.2c-2.7-.7-5.4.9-6.1 3.5-.7 2.7.9 5.4 3.5 6.1l18.3 4.9M228.4 66.7l-23.1-6.2c-2.7-.7-5.4.9-6.1 3.5-.7 2.7.9 5.4 3.5 6.1l23.1 6.2M235.8 58.3l-26-7c-2.7-.7-5.4.9-6.1 3.5-.7 2.7.9 5.4 3.5 6.1l21.3 5.7" />
                      <path fill="#a9ddf3"
                        d="M207.9 74.7l-2.2-.6c-1.1-.3-2.2.3-2.4 1.4-.3 1.1.3 2.2 1.4 2.4l2.2.6 1-3.8zM206.7 64l-2.2-.6c-1.1-.3-2.2.3-2.4 1.4-.3 1.1.3 2.2 1.4 2.4l2.2.6 1-3.8zM211.2 54.8l-2.2-.6c-1.1-.3-2.2.3-2.4 1.4-.3 1.1.3 2.2 1.4 2.4l2.2.6 1-3.8zM234.6 49.4l-2.2-.6c-1.1-.3-2.2.3-2.4 1.4-.3 1.1.3 2.2 1.4 2.4l2.2.6 1-3.8z" />
                      <path fill="#fff" stroke="#3a5e77" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"
                        d="M263.3 96.7c41.4 14.9 84.1 30.7 108.2 35.5l14-52.3C352 70 313.6 63.5 273.6 58.1" />
                      <path fill="#fff" stroke="#3a5e77" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5"
                        d="M278.2 59.3l-18.6-10 2.5 11.9-10.7 6.5 9.9 8.7-13.9 6.4 9.1 5.9-13.2 9.2 23.1-.9M284.5 100.1c-.4 4 1.8 8.9 6.7 14.8 3.5-1.8 6.7-3.6 9.7-5.5 1.8 4.2 5.1 8.9 10.1 14.1 2.7-2.1 5.1-4.4 7.1-6.8 4.1 3.4 9 7 14.7 11 1.2-3.4 1.8-7 1.7-10.9M314 66.7s5.4-5.7 12.6-7.4c1.7 2.9 3.3 5.7 4.9 8.6 3.8-2.5 9.8-4.4 18.2-5.7.1 3.1.1 6.1 0 9.2 5.5-1 12.5-1.6 20.8-1.9-1.4 3.9-2.5 8.4-2.5 8.4" />
                    </g>
                  </g>
                </svg>
              </div>
            </div>
          )}

          {/* Error banner */}
          {error && (
            <div className="mb-6 bg-red-900/20 border border-red-500/50 rounded-xl p-3 text-red-300 text-sm flex items-start gap-2">
              <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          {!magicLinkStep && (
            <>
              <form onSubmit={handleEmailLogin} className="space-y-4">
                <div className="relative">
                  <input
                    ref={emailInputRef}
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 pl-10 text-gold-200 placeholder:text-gold-200/30 focus:outline-none focus:border-gold-500/50 transition"
                    required
                    maxLength={254}
                  />
                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gold-400/60 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>

                <div className="relative">
                  <input
                    ref={passwordInputRef}
                    type={showPassword ? "text" : "password"}
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 pl-10 pr-12 text-gold-200 placeholder:text-gold-200/30 focus:outline-none focus:border-gold-500/50 transition"
                    required
                    
                  />
                  <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gold-400/60 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                  </svg>

                  {/* Eye toggle button — drives the Yeti finger-spread animation */}
                  <button
                    ref={passwordToggleRef}
                    type="button"
                    onClick={handleTogglePassword}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gold-400/70 hover:text-gold-300 transition p-1"
                    tabIndex={0}
                  >
                    {showPassword ? (
                      // eye-off icon
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                      </svg>
                    ) : (
                      // eye icon
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                          d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                      </svg>
                    )}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-gold-500 text-royal-950 font-semibold py-3 rounded-full hover:bg-gold-400 transition disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-gold-500/20"
                >
                  {loading ? "Signing in..." : "Login"}
                </button>
              </form>

              <div className="mt-6 text-center">
                <button
                  onClick={() => setShowMoreOptions(!showMoreOptions)}
                  className="text-gold-400 hover:text-gold-300 text-sm font-medium transition flex items-center justify-center gap-2 mx-auto group"
                >
                  <span>{showMoreOptions ? "Hide Options" : "More Options"}</span>
                  <svg
                    className={`w-4 h-4 transition-transform duration-300 ${showMoreOptions ? "rotate-180" : ""} group-hover:translate-y-0.5`}
                    fill="none" stroke="currentColor" viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                <div
                  className={`mt-4 space-y-3 transition-all duration-500 ease-in-out overflow-hidden ${
                    showMoreOptions ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
                  }`}
                >
                  <button
                    onClick={() => handleSocialLogin("google")}
                    className="w-full flex items-center justify-center gap-3 bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white hover:bg-white/10 transition"
                  >
                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                    </svg>
                    Continue with Google
                  </button>

                  <button
                    onClick={() => handleSocialLogin("facebook")}
                    className="w-full flex items-center justify-center gap-3 bg-[#1877F2]/20 border border-[#1877F2]/30 rounded-xl px-4 py-3 text-white hover:bg-[#1877F2]/30 transition"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                    </svg>
                    Continue with Facebook
                  </button>

                  <button
                    onClick={() => {
                      setMagicLinkStep(true);
                      setShowMoreOptions(false);
                    }}
                    className="w-full flex items-center justify-center gap-3 border border-gold-500/40 text-gold-400 rounded-xl px-4 py-3 hover:bg-gold-500/10 transition font-medium"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    Magic Link
                  </button>
                </div>
              </div>
            </>
          )}

          {magicLinkStep && (
            <div className="space-y-4">
              <button
                onClick={handleBackToLogin}
                className="text-gold-400 hover:text-gold-300 text-sm flex items-center gap-2 transition mb-4"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back
              </button>

              {!magicLinkSent ? (
                <>
                  <p className="text-gold-200/80 text-sm">
                    Enter your registered email to receive a secure login link.
                  </p>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={magicEmail}
                    onChange={(e) => setMagicEmail(e.target.value)}
                    className="w-full bg-royal-900/50 border border-white/10 rounded-xl px-4 py-3 text-gold-200 placeholder:text-gold-200/30 focus:outline-none focus:border-gold-500/50 transition"
                  />
                  <button
                    onClick={handleMagicLink}
                    className="w-full bg-gold-500 text-royal-950 font-semibold py-3 rounded-full hover:bg-gold-400 transition"
                  >
                    Send Magic Link
                  </button>
                </>
              ) : (
                <div className="text-center animate-fadeIn">
                  <div className="text-5xl mb-4">✉️</div>
                  <h3 className="text-white text-xl font-semibold mb-2 font-[family-name:var(--font-display)]">
                    Check Your Email
                  </h3>
                  <p className="text-gold-200/60 text-sm">
                    We sent a magic link to <strong className="text-gold-400">{magicEmail}</strong>. Click the link to sign in instantly.
                  </p>
                  <button
                    onClick={handleBackToLogin}
                    className="mt-6 text-gold-400 hover:text-gold-300 underline text-sm transition"
                  >
                    ← Back to login
                  </button>
                </div>
              )}
            </div>
          )}

          <p className="text-gold-200/40 text-xs text-center mt-8">
            Staff & student portal.{" "}
            <a href="/admissions" className="text-gold-400 underline">
              New applicant? Apply here.
            </a>
          </p>
        </div>
      </main>

      {/* Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)}>
        <div className="text-center">
          <div className={`text-4xl mb-4 ${modalType === "error" ? "text-red-400" : "text-gold-400"}`}>
            {modalType === "error" ? "❌" : "ℹ️"}
          </div>
          <h2 className={`text-xl font-bold mb-2 font-[family-name:var(--font-display)] ${
            modalType === "error" ? "text-red-300" : "text-gold-400"
          }`}>
            {modalTitle}
          </h2>
          <p className="text-gold-200/80 text-sm leading-relaxed">{modalMessage}</p>
          <button
            onClick={() => setModalOpen(false)}
            className="mt-6 bg-gold-500 text-royal-950 px-6 py-2 rounded-full font-semibold hover:bg-gold-400 transition"
          >
            Dismiss
          </button>
        </div>
      </Modal>

      {/* Yeti container styles + animations */}
      <style jsx global>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes scaleIn {
          from { transform: scale(0.95); opacity: 0; }
          to   { transform: scale(1); opacity: 1; }
        }
        .animate-fadeIn  { animation: fadeIn 0.2s ease-out; }
        .animate-scaleIn { animation: scaleIn 0.3s cubic-bezier(0.22, 1, 0.36, 1); }

        input[type="password"]::-ms-reveal,
        input[type="password"]::-ms-clear,
        input[type="password"]::-webkit-credentials-auto-fill-button,
        input[type="password"]::-webkit-password-toggle-button {
        display: none !important;
        }

        /* Yeti circular avatar */
        .yetiSvgContainer {
          position: relative;
          width: 160px;
          height: 160px;
          margin: 0 auto 1.25rem;
          border-radius: 50%;
          pointer-events: none;
        }
        .yetiSvgContainer > div {
          position: relative;
          width: 100%;
          height: 0;
          overflow: hidden;
          border-radius: 50%;
          padding-bottom: 100%;
        }
        .yetiSvgContainer .mySVG {
          position: absolute;
          left: 0;
          top: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
        }
        .yetiSvgContainer:after {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          z-index: 10;
          width: inherit;
          height: inherit;
          box-sizing: border-box;
          border: solid 2.5px rgba(212, 175, 55, 0.6);   /* gold ring */
          border-radius: 50%;
          box-shadow: 0 0 24px rgba(212, 175, 55, 0.25);
          pointer-events: none;
        }
      `}</style>
    </>
  );
}