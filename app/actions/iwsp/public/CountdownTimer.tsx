import { clientEntry, on, type Handle } from "remix/component";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isOver: boolean;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRotation: number;
  alpha: number;
}

const TARGET_TIME = new Date("2026-05-30T10:30:00+09:00").getTime();
const CONFETTI_COLORS = ["#CC1A1A", "#C8971A", "#FFFFFF"] as const;

function calculateTimeLeft(): TimeLeft {
  const difference = TARGET_TIME - Date.now();
  if (difference <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isOver: true };
  }

  return {
    days: Math.floor(difference / (1000 * 60 * 60 * 24)),
    hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((difference / 1000 / 60) % 60),
    seconds: Math.floor((difference / 1000) % 60),
    isOver: false,
  };
}

function pad(num: number): string {
  return String(num).padStart(2, "0");
}

// 外部パッケージを使わずに Canvas で紙吹雪を描画する
function launchConfetti(signal: AbortSignal): void {
  const canvas = document.createElement("canvas");
  canvas.style.position = "fixed";
  canvas.style.inset = "0";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.pointerEvents = "none";
  canvas.style.zIndex = "9999";
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    return;
  }

  const particles: ConfettiParticle[] = [];
  const endTime = Date.now() + 3000;
  let rafId = 0;

  const spawnBurst = (originX: number, baseAngleDeg: number) => {
    for (let i = 0; i < 4; i++) {
      const angle = ((baseAngleDeg + (Math.random() - 0.5) * 55) * Math.PI) / 180;
      const speed = 10 + Math.random() * 10;
      particles.push({
        x: originX,
        y: canvas.height * 0.8,
        vx: Math.cos(angle) * speed,
        vy: -Math.sin(angle) * speed,
        size: 6 + Math.random() * 5,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        vRotation: (Math.random() - 0.5) * 0.25,
        alpha: 1,
      });
    }
  };

  const cleanup = () => {
    cancelAnimationFrame(rafId);
    canvas.remove();
  };

  signal.addEventListener("abort", cleanup, { once: true });

  const frame = () => {
    if (signal.aborted) return;

    if (Date.now() < endTime) {
      spawnBurst(0, 60);
      spawnBurst(canvas.width, 120);
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.vx *= 0.985;
      p.vy = p.vy * 0.985 + 0.35;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.vRotation;
      if (Date.now() >= endTime) {
        p.alpha -= 0.015;
      }

      if (p.alpha <= 0 || p.y > canvas.height + 20) {
        particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }

    if (Date.now() < endTime || particles.length > 0) {
      rafId = requestAnimationFrame(frame);
    } else {
      cleanup();
    }
  };

  rafId = requestAnimationFrame(frame);
}

export const CountdownTimer = clientEntry(import.meta.url, function CountdownTimer(handle: Handle) {
  let timeLeft: TimeLeft = { days: 0, hours: 0, minutes: 0, seconds: 0, isOver: false };

  handle.queueTask((signal) => {
    const sync = () => {
      const next = calculateTimeLeft();
      timeLeft = next;
      void handle.update();
      return next.isOver;
    };

    if (sync()) return;

    const interval = setInterval(() => {
      if (sync()) {
        clearInterval(interval);
      }
    }, 1000);

    signal.addEventListener("abort", () => clearInterval(interval), { once: true });
  });

  return () => {
    if (timeLeft.isOver) {
      return (
        <div className="countdown-container ended finished">
          <div className="live-status-badge finished">
            <span className="live-status-text">EVENT FINISHED</span>
          </div>
          <span className="countdown-ended-text">イベントは終了しました</span>
          <p className="countdown-sub-text">たくさんのご来場ありがとうございました！</p>

          {/* 動員数速報表示 */}
          <div className="attendance-flash">
            <span className="attendance-label">速報動員数</span>
            <span className="attendance-value">
              2,833<span className="attendance-unit">人</span>
            </span>
          </div>

          {/* 紙吹雪の確認ボタン */}
          <button
            type="button"
            className="confetti-demo-btn"
            mix={on("click", (_event, signal) => {
              launchConfetti(signal);
            })}
          >
            🎉 紙吹雪演出を確認する
          </button>
        </div>
      );
    }

    return (
      <div className="countdown-container">
        <div className="countdown-label">
          <span className="countdown-pulse-dot" />
          COUNTDOWN TO EVENT
        </div>
        <div className="countdown-grid">
          <div className="countdown-item">
            <span className="countdown-num">{pad(timeLeft.days)}</span>
            <span className="countdown-unit">DAYS</span>
          </div>
          <div className="countdown-colon">:</div>
          <div className="countdown-item">
            <span className="countdown-num">{pad(timeLeft.hours)}</span>
            <span className="countdown-unit">HOURS</span>
          </div>
          <div className="countdown-colon">:</div>
          <div className="countdown-item">
            <span className="countdown-num">{pad(timeLeft.minutes)}</span>
            <span className="countdown-unit">MINS</span>
          </div>
          <div className="countdown-colon">:</div>
          <div className="countdown-item">
            <span className="countdown-num">{pad(timeLeft.seconds)}</span>
            <span className="countdown-unit">SECS</span>
          </div>
        </div>
        <p className="countdown-days-go">
          {timeLeft.days} {timeLeft.days === 1 ? "day" : "days"} to go
        </p>
      </div>
    );
  };
});

export default CountdownTimer;
