# SKYBOUND: Lost World 3D
## Jalankan lokal
`npm start` atau `python3 -m http.server 3000`, lalu buka localhost. Jangan dibuka langsung sebagai file.
## Deploy Vercel
Upload ke GitHub, import di Vercel, preset "Other", tanpa build command. Atau jalankan `npx vercel`.
## Offline
Buka sekali saat online sampai selesai dimuat (Three.js diambil dari CDN lalu di-cache). Saat memperbarui file, naikkan versi cache di service-worker.js.
## Kontrol
WASD, Space, Shift, E, Esc, drag mouse. HP: joystick, tombol, geser layar.
## Struktur
index.html, style.css, src/ (main, world, storage, audio), public/assets/icons, manifest.json, service-worker.js (di root agar mencakup seluruh situs).
