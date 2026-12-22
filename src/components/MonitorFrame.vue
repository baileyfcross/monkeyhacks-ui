<script setup lang="ts">
/** Decorative old monitor around a tool page. The page itself scrolls underneath the casing. */
</script>

<template>
  <div class="frame">
    <div class="glass" aria-hidden="true">
      <div class="scan-band"></div>
      <div class="shutter shutter-top"></div>
      <div class="shutter shutter-bottom"></div>
    </div>
    <nav class="chin" aria-label="Monitor">
      <RouterLink to="/" class="back">&larr; Back to Desk</RouterLink>
      <span class="brand" aria-hidden="true">MonkeyTron 3000</span>
      <span class="controls" aria-hidden="true">
        <span class="knob"></span>
        <span class="knob"></span>
        <span class="led"></span>
      </span>
    </nav>
  </div>
</template>

<style scoped>
.frame {
  position: fixed;
  inset: 0;
  z-index: 10;
  overflow: hidden;
  pointer-events: none;
}

.glass {
  position: absolute;
  inset: var(--bezel) var(--bezel) var(--chin);
  border-radius: 24px;
  overflow: hidden;
  background: repeating-linear-gradient(rgba(0, 0, 0, 0.17) 0 1px, transparent 1px 4px);
}

/* The casing is one huge shadow around the glass, which leaves the page visible inside it. */
.frame::before {
  content: '';
  position: absolute;
  inset: var(--bezel) var(--bezel) var(--chin);
  z-index: 1;
  border-radius: 24px;
  box-shadow:
    inset 0 0 14px rgba(0, 0, 0, 0.9),
    inset 0 0 80px rgba(0, 0, 0, 0.45),
    inset 0 0 40px color-mix(in srgb, var(--accent) 14%, transparent),
    0 0 0 8px #14171c,
    0 0 0 10px #7d7564,
    0 0 0 100vmax #b9b09c;
}

.scan-band {
  position: absolute;
  inset: 0 0 auto;
  height: 110px;
  background: linear-gradient(transparent, rgba(255, 255, 255, 0.035), transparent);
  animation: scan 7s linear infinite;
}

/* Two halves slide apart from a bright line, like an old screen warming up. */
.shutter {
  position: absolute;
  inset: 0;
  background: #05080c;
  animation: 420ms 120ms cubic-bezier(0.7, 0, 0.3, 1) both;
}

.shutter-top {
  bottom: 50%;
  border-bottom: 3px solid var(--accent);
  animation-name: open-top;
}

.shutter-bottom {
  top: 50%;
  border-top: 3px solid var(--accent);
  animation-name: open-bottom;
}

.chin {
  position: absolute;
  inset: auto var(--bezel) 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: calc(var(--chin) - 10px);
  color: #38332a;
}

.back {
  padding: 0.35rem 0.8rem;
  border: 1px solid #6f6857;
  border-radius: 6px;
  background: #d3cbb8;
  box-shadow: 0 2px 0 #6f6857;
  color: #24201a;
  font-size: 0.88rem;
  font-weight: 700;
  text-decoration: none;
  pointer-events: auto;
}

.back:hover {
  background: #e6dfce;
}

.back:active {
  box-shadow: none;
  transform: translateY(2px);
}

.back:focus-visible {
  outline-color: #24201a;
}

.brand {
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}

.controls {
  display: flex;
  align-items: center;
  gap: 0.7rem;
}

.knob {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: linear-gradient(135deg, #6b6557, #2f2b24);
}

.led {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 10px 2px var(--accent);
}

@keyframes scan {
  from {
    transform: translateY(-110px);
  }

  to {
    transform: translateY(100vh);
  }
}

@keyframes open-top {
  to {
    transform: translateY(-101%);
  }
}

@keyframes open-bottom {
  to {
    transform: translateY(101%);
  }
}

@media (max-width: 560px) {
  .brand {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .scan-band,
  .shutter {
    display: none;
  }
}
</style>
