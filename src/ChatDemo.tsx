import React from "react";
import {
  AbsoluteFill,
  interpolate,
  useCurrentFrame,
  useVideoConfig,
  spring,
  Img,
  staticFile,
} from "remotion";

// ─── DATA ─────────────────────────────────────────────────────────────────────

const USER_MESSAGE = "What do you do?";

const BULLETS = [
  { emoji: "🎓", title: "Tutoring & Academic Advising",    desc: "personalized subject tutoring, degree planning, course selection" },
  { emoji: "📋", title: "Enrollment Management",           desc: "admissions, prospect outreach, yield analytics, campus visits" },
  { emoji: "💰", title: "Financial Aid",                   desc: "FAFSA guidance, aid estimation, scholarship matching, appeals" },
  { emoji: "🏫", title: "Student Services",                desc: "campus FAQs, housing & dining, student orgs, crisis support" },
  { emoji: "📚", title: "Academic Affairs",                desc: "degree audits, course registration, faculty connections" },
  { emoji: "💵", title: "Finance & Administration",        desc: "student billing, department budgets, procurement, facilities" },
  { emoji: "🔬", title: "Research & Innovation",           desc: "grant discovery, proposal building, compliance monitoring" },
  { emoji: "🖥️", title: "IT & Data Governance",          desc: "help desk, cybersecurity, system status" },
  { emoji: "🎯", title: "Advancement & Communications",    desc: "donor intelligence, alumni engagement, outreach" },
  { emoji: "🏈", title: "Athletics",                       desc: "recruiting compliance, eligibility, NIL guidance, game day ops" },
  { emoji: "🔍", title: "Recruitment Intelligence",        desc: "social media lead scouting, outreach drafting, pipeline reporting" },
  { emoji: "📝", title: "Transfer Credit Evaluation",      desc: "transcript review, course equivalency matching, evaluation reports" },
];

// ─── TIMELINE (frames @ 30fps) ────────────────────────────────────────────────

const WINDOW_IN           = 0;
const GREETING_IN         = 15;
const USER_TYPING_START   = 55;
const USER_TYPING_END     = 120;
const USER_MSG_APPEAR     = 133;
const THINKING_START      = 143;
const THINKING_END        = 200;
const RESPONSE_INTRO_IN   = 207;
const BULLETS_START       = 255;
const BULLET_STAGGER      = 28;                                     // ~0.93s between bullets
const BULLETS_END         = BULLETS_START + BULLETS.length * BULLET_STAGGER; // 591
const OUTRO_IN            = BULLETS_END + 10;                       // 601
const HOLD_END            = OUTRO_IN + 75;                          // 676
const CHAT_FADE_END       = HOLD_END + 40;                          // 716
const END_CARD_FADE_IN    = HOLD_END + 20;                          // 696
const END_CARD_HOLD       = HOLD_END + 65;                          // 741
export const TOTAL_FRAMES = END_CARD_HOLD + 115;                    // 856 ≈ 28.5s

// ─── SCROLL KEYFRAMES ────────────────────────────────────────────────────────
// Container height: 458px. Base before bullets: ~224px. Each bullet ≈ 47px.
// Overflow starts after bullet 5 (224 + 5*47 = 459).
const SCROLL_KF_FRAMES = [
  0,
  BULLETS_START + 5 * BULLET_STAGGER + 18,  // 413 — just at edge
  BULLETS_START + 6 * BULLET_STAGGER + 18,  // 441
  BULLETS_START + 7 * BULLET_STAGGER + 18,  // 469
  BULLETS_START + 8 * BULLET_STAGGER + 18,  // 497
  BULLETS_START + 9 * BULLET_STAGGER + 18,  // 525
  BULLETS_START + 10 * BULLET_STAGGER + 18, // 553
  BULLETS_START + 11 * BULLET_STAGGER + 18, // 581
  BULLETS_END + 18,                          // 609
  OUTRO_IN + 28,                             // 629
];
const SCROLL_KF_Y = [0, 0, 47, 94, 141, 188, 235, 282, 329, 359];

// ─── HELPERS ──────────────────────────────────────────────────────────────────

const clamp = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

const fadeIn = (frame: number, start: number, dur = 20) =>
  interpolate(frame, [start, start + dur], [0, 1], clamp);

// ─── SUB-COMPONENTS ───────────────────────────────────────────────────────────

interface LogoProps { height: number }
const IblLogo: React.FC<LogoProps> = ({ height }) => (
  <Img
    src={staticFile("iblailogo.png")}
    style={{ height, width: "auto" }}
  />
);

const Avatar: React.FC = () => (
  <Img
    src={staticFile("joseph.jpg")}
    style={{ width: 36, height: 36, borderRadius: "50%", flexShrink: 0, objectFit: "cover" }}
  />
);

const TypingIndicator: React.FC<{ frame: number }> = ({ frame }) => (
  <div style={{
    display: "flex", gap: 5, padding: "11px 14px",
    background: "white", border: "1px solid #e2e8f0",
    borderRadius: "0 14px 14px 14px", width: 58,
    boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
  }}>
    {[0, 1, 2].map((i) => (
      <div key={i} style={{
        width: 7, height: 7, borderRadius: "50%", background: "#94a3b8",
        transform: `translateY(${Math.sin(frame / 7 + i * 2.1) * 3}px)`,
      }} />
    ))}
  </div>
);

interface BulletProps { emoji: string; title: string; desc: string; progress: number }
const BulletItem: React.FC<BulletProps> = ({ emoji, title, desc, progress }) => (
  <div style={{
    display: "flex", gap: 8, alignItems: "flex-start",
    opacity: progress, transform: `translateX(${(1 - progress) * -10}px)`,
  }}>
    <span style={{ fontSize: 15, flexShrink: 0, lineHeight: "1.5" }}>{emoji}</span>
    <div style={{ fontSize: 13, lineHeight: 1.5, color: "#374151" }}>
      <strong style={{ color: "#111827" }}>{title}</strong>{" — "}
      <span style={{ color: "#6b7280" }}>{desc}</span>
    </div>
  </div>
);

// ─── MAIN COMPOSITION ─────────────────────────────────────────────────────────

export const ChatDemo: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const scale = width / 1280;

  // Window entrance spring
  const windowSpring = spring({ frame, fps, config: { damping: 20, stiffness: 110, mass: 1 } });
  const windowY      = interpolate(windowSpring, [0, 1], [50, 0]);
  const windowOpacity = interpolate(frame, [WINDOW_IN, WINDOW_IN + 12], [0, 1], clamp);

  // Input typing
  const typedCount = Math.floor(
    interpolate(frame, [USER_TYPING_START, USER_TYPING_END], [0, USER_MESSAGE.length], clamp)
  );
  const inputText    = frame >= USER_MSG_APPEAR ? "" : frame >= USER_TYPING_START ? USER_MESSAGE.slice(0, typedCount) : "";
  const inputFocused = frame >= USER_TYPING_START && frame < USER_MSG_APPEAR;
  const showCursor   = inputFocused && typedCount < USER_MESSAGE.length;
  const sendActive   = frame >= USER_TYPING_START && frame < USER_MSG_APPEAR && typedCount > 0;

  // Message visibility
  const greetingP = fadeIn(frame, GREETING_IN);
  const userMsgP  = fadeIn(frame, USER_MSG_APPEAR);
  const showThink = frame >= THINKING_START && frame < THINKING_END;
  const introP    = fadeIn(frame, RESPONSE_INTRO_IN);
  const bulletP   = BULLETS.map((_, i) => fadeIn(frame, BULLETS_START + i * BULLET_STAGGER, 18));
  const outroP    = fadeIn(frame, OUTRO_IN);

  // Scroll
  const scrollY = interpolate(frame, SCROLL_KF_FRAMES, SCROLL_KF_Y, clamp);

  // Phase opacities
  const chatOpacity = interpolate(frame, [HOLD_END, CHAT_FADE_END], [1, 0], clamp);
  const endCardOpacity = Math.min(
    interpolate(frame, [END_CARD_FADE_IN, END_CARD_HOLD], [0, 1], clamp),
    interpolate(frame, [TOTAL_FRAMES - 35, TOTAL_FRAMES - 5], [1, 0], clamp)
  );

  return (
    <AbsoluteFill style={{
      background: "linear-gradient(145deg, #0f172a 0%, #1a1744 55%, #0c1022 100%)",
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    }}>
      {/* Scale wrapper — renders at 1280×720 base then scales to fill canvas */}
      <div style={{
        position: "absolute",
        top: 0, left: 0,
        width: 1280, height: 720,
        transform: `scale(${scale})`,
        transformOrigin: "top left",
      }}>

      {/* ═══════════ CHAT PHASE ═══════════ */}
      <div style={{ position: "absolute", inset: 0, opacity: chatOpacity }}>

        {/* Ambient glows */}
        <div style={{ position: "absolute", top: "6%", left: "3%", width: 340, height: 340, borderRadius: "50%", background: "radial-gradient(circle, rgba(79,142,247,0.07) 0%, transparent 70%)", pointerEvents: "none" }} />
        <div style={{ position: "absolute", bottom: "8%", right: "3%", width: 300, height: 300, borderRadius: "50%", background: "radial-gradient(circle, rgba(124,58,237,0.08) 0%, transparent 70%)", pointerEvents: "none" }} />

        {/* Top bar */}
        <div style={{
          position: "absolute", top: 0, left: 0, right: 0, height: 56,
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "0 36px",
        }}>
          <IblLogo height={28} />

          <div style={{
            background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 8, padding: "5px 20px",
            color: "rgba(255,255,255,0.45)", fontSize: 13,
            display: "flex", alignItems: "center", gap: 8,
          }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e", opacity: 0.85 }} />
            ibl.ai
          </div>

          <div style={{ width: 88 }} />
        </div>

        {/* Chat window — centered below top bar */}
        <div style={{
          position: "absolute", inset: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
          paddingTop: 48,
        }}>
          <div style={{
            width: 510,
            transform: `translateY(${windowY}px)`,
            opacity: windowOpacity,
          }}>
            <div style={{
              background: "#ffffff", borderRadius: 18,
              boxShadow: "0 32px 96px rgba(0,0,0,0.65), 0 8px 24px rgba(0,0,0,0.3)",
              overflow: "hidden",
            }}>

              {/* Header */}
              <div style={{
                display: "flex", alignItems: "center", gap: 10,
                padding: "13px 15px", borderBottom: "1px solid #f1f5f9", background: "white",
              }}>
                <Avatar />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 15, color: "#111", lineHeight: 1.2 }}>Joseph</div>
                  <div style={{ fontSize: 11.5, color: "#6b7280", display: "flex", alignItems: "center", gap: 4, marginTop: 2 }}>
                    <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#22c55e" }} />
                    AI Campus Assistant
                  </div>
                </div>
                <div style={{ display: "flex", gap: 5 }}>
                  <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#f8fafc", display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: 17 }}>⋮</div>
                  <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#f8fafc", display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: 13 }}>✕</div>
                </div>
              </div>

              {/* Messages */}
              <div style={{ height: 458, overflow: "hidden", padding: "14px 14px 0", background: "#fafafa" }}>
                <div style={{ transform: `translateY(${-scrollY}px)`, display: "flex", flexDirection: "column", gap: 12 }}>

                  {/* Greeting */}
                  <div style={{ display: "flex", gap: 10, alignItems: "flex-start", opacity: greetingP, transform: `translateY(${(1 - greetingP) * 8}px)` }}>
                    <Avatar />
                    <div style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "0 14px 14px 14px", padding: "10px 13px", fontSize: 14, lineHeight: 1.55, color: "#1a1a1a", maxWidth: "85%", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
                      Hello, I&apos;m Joseph.{" "}
                      <span style={{ color: "#4f8ef7" }}>How may I help you today?</span>
                    </div>
                  </div>

                  {/* Disclaimer */}
                  {greetingP > 0.3 && (
                    <div style={{ textAlign: "center", fontSize: 11, color: "#cbd5e1", opacity: greetingP, padding: "0 8px" }}>
                      AI is capable of making mistakes. Please review all responses.
                    </div>
                  )}

                  {/* User message */}
                  {userMsgP > 0 && (
                    <div style={{ display: "flex", justifyContent: "flex-end", opacity: userMsgP, transform: `translateY(${(1 - userMsgP) * 8}px)` }}>
                      <div style={{ background: "#4f8ef7", color: "white", borderRadius: "14px 0 14px 14px", padding: "10px 14px", fontSize: 14, lineHeight: 1.5, maxWidth: "75%", boxShadow: "0 2px 8px rgba(79,142,247,0.35)" }}>
                        {USER_MESSAGE}
                      </div>
                    </div>
                  )}

                  {/* Thinking */}
                  {showThink && (
                    <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                      <Avatar />
                      <TypingIndicator frame={frame} />
                    </div>
                  )}

                  {/* Joseph response */}
                  {introP > 0 && (
                    <div style={{ display: "flex", gap: 10, alignItems: "flex-start", opacity: introP, transform: `translateY(${(1 - introP) * 8}px)` }}>
                      <Avatar />
                      <div style={{ background: "white", border: "1px solid #e2e8f0", borderRadius: "0 14px 14px 14px", padding: "12px 14px", fontSize: 13.5, lineHeight: 1.55, color: "#1f2937", maxWidth: "93%", boxShadow: "0 1px 3px rgba(0,0,0,0.04)" }}>
                        <p style={{ margin: "0 0 10px 0", color: "#111827" }}>
                          Hi! I&apos;m <strong>Joseph</strong> — a comprehensive AI assistant built for universities. I work with a team of specialists to help across every function of campus life:
                        </p>
                        <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                          {BULLETS.map((b, i) =>
                            bulletP[i] > 0 ? <BulletItem key={i} {...b} progress={bulletP[i]} /> : null
                          )}
                        </div>
                        {outroP > 0 && (
                          <p style={{ margin: "10px 0 0 0", opacity: outroP, transform: `translateY(${(1 - outroP) * 6}px)`, color: "#374151", fontStyle: "italic" }}>
                            Just ask me anything — I&apos;ll bring in the right expertise to help!
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  <div style={{ height: 14 }} />
                </div>
              </div>

              {/* Input */}
              <div style={{ padding: "11px 13px", background: "white", borderTop: "1px solid #f1f5f9", display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{
                  flex: 1, minHeight: 40, background: "#f8fafc",
                  border: `1.5px solid ${inputFocused ? "#4f8ef7" : "#e2e8f0"}`,
                  borderRadius: 10, padding: "9px 13px", fontSize: 14,
                  color: inputText ? "#111" : "#94a3b8",
                  display: "flex", alignItems: "center",
                  boxShadow: inputFocused ? "0 0 0 3px rgba(79,142,247,0.12)" : "none",
                }}>
                  <span>{inputText || (!inputFocused ? "Ask me anything…" : "\u00A0")}</span>
                  {showCursor && (
                    <span style={{ display: "inline-block", width: 2, height: 15, background: "#4f8ef7", marginLeft: 1, opacity: Math.floor(frame / 8) % 2 === 0 ? 1 : 0 }} />
                  )}
                </div>
                <div style={{
                  width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                  background: sendActive ? "#4f8ef7" : "#e2e8f0",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 16, color: sendActive ? "white" : "#94a3b8",
                  boxShadow: sendActive ? "0 2px 8px rgba(79,142,247,0.45)" : "none",
                }}>↑</div>
              </div>
            </div>
          </div>
        </div>

        {/* Caption */}
        <div style={{
          position: "absolute", bottom: 22, left: 0, right: 0,
          textAlign: "center", color: "rgba(255,255,255,0.38)", fontSize: 12.5,
          opacity: interpolate(frame, [20, 45], [0, 1], clamp),
          letterSpacing: "0.03em",
        }}>
          Joseph — AI Campus Assistant · ibl.ai
        </div>
      </div>

      {/* ═══════════ END CARD ═══════════ */}
      <div style={{
        position: "absolute", inset: 0,
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        opacity: endCardOpacity,
        gap: 24,
      }}>
        {/* Larger ambient glows */}
        <div style={{ position: "absolute", top: "18%", left: "18%", width: 420, height: 420, borderRadius: "50%", background: "radial-gradient(circle, rgba(79,142,247,0.1) 0%, transparent 70%)", pointerEvents: "none" }} />
        <div style={{ position: "absolute", bottom: "18%", right: "18%", width: 380, height: 380, borderRadius: "50%", background: "radial-gradient(circle, rgba(124,58,237,0.1) 0%, transparent 70%)", pointerEvents: "none" }} />

        <IblLogo height={72} />

        <div style={{
          fontSize: 22,
          color: "#4f8ef7",
          fontStyle: "italic",
          letterSpacing: "0.01em",
          opacity: 0.95,
        }}>
          Your code. Your data. Your infrastructure.
        </div>
      </div>

      </div>{/* end scale wrapper */}
    </AbsoluteFill>
  );
};
