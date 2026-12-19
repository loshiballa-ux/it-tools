<template>
  <div class="dk">
    <slot />
  </div>
</template>

<style>
.dk { display: flex; flex-direction: column; gap: 16px; max-width: 900px; margin: 0 auto; }
.dk-card { border: 1px solid rgba(134, 187, 160, 0.45); border-radius: 18px; padding: 20px; background: rgba(134, 187, 160, 0.08); }
.dk-title { font-weight: 800; font-size: 16px; margin: 0 0 14px; }
.dk-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 14px; }
.dk-l { display: block; font-size: 13px; font-weight: 700; margin: 0 0 6px; opacity: 0.8; }
.dk-in { width: 100%; box-sizing: border-box; padding: 11px 13px; font-size: 15px; border-radius: 12px; border: 1.5px solid rgba(134, 187, 160, 0.6); background: transparent; color: inherit; outline: none; font-family: inherit; }
.dk-in:focus { border-color: #4f8f72; box-shadow: 0 0 0 4px rgba(79, 143, 114, 0.22); }
textarea.dk-in { min-height: 120px; resize: vertical; font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 13px; }
.dk-btn { border: 0; border-radius: 999px; padding: 11px 22px; font-weight: 700; color: #fff; cursor: pointer; background: #4f8f72; font-size: 14px; transition: transform 0.15s, box-shadow 0.15s; }
.dk-btn:hover { transform: translateY(-2px); box-shadow: 0 10px 22px rgba(47, 74, 60, 0.25); }
.dk-btn:disabled { opacity: 0.5; cursor: default; transform: none; box-shadow: none; }
.dk-btn.alt { background: rgba(134, 187, 160, 0.3); color: inherit; }
.dk-row { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
.dk-out { font-family: ui-monospace, Menlo, Consolas, monospace; font-size: 13px; white-space: pre-wrap; word-break: break-all; padding: 14px; border-radius: 12px; background: rgba(134, 187, 160, 0.16); }
.dk-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }
.dk-stat { border-radius: 18px; padding: 16px; color: #25322b; background: #86bba0; }
.dk-stat small { display: block; opacity: 0.75; font-size: 12px; }
.dk-stat b { display: block; font-size: 24px; font-weight: 800; margin-top: 4px; word-break: break-word; }
.dk-s2 { background: #f2e2c6; }
.dk-s3 { background: #cfe3d4; }
.dk-s4 { background: #e7efe6; }
.dk-warn { color: #c05a6a; font-size: 14px; }
.dk-muted { opacity: 0.7; font-size: 13px; }
</style>
