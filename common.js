// common.js — спільна логіка для всіх сторінок ТехОблік

const APP_VERSION = "v25";
const DB_BASE_URL = "https://oblk-61474-default-rtdb.firebaseio.com";
const DELETE_PIN_CODE = "1104";
const GENERATOR_PIN_CODE = "1104";
const GENERATOR_ACCESS_KEY = "gen_access_unlocked";
const DEFAULT_OIL_LIMIT_HOURS = 20.0;
const MAX_CYLINDER_FILLS = 8;
const POLL_INTERVAL_MS = 3000;

const DEFAULT_CYL_SPECS = {
    volumeLiters: 18.5,
    tareWeightKg: 7.0,
    maxFillPercent: 80,
    gasDensity: 0.54
};

function requireGeneratorPin(options = {}) {
    const { rememberInSession = true } = options;
    if (rememberInSession && sessionStorage.getItem(GENERATOR_ACCESS_KEY) === "1") {
        return true;
    }

    const pin = prompt("Введіть PIN-код для доступу до розділу обслуговування генератора:");
    if (pin === GENERATOR_PIN_CODE) {
        if (rememberInSession) {
            sessionStorage.setItem(GENERATOR_ACCESS_KEY, "1");
        }
        return true;
    }

    if (pin !== null) {
        alert("Невірний PIN-код. Розділ генераторів тимчасово доступний лише адміністратору.");
    }
    return false;
}

function lockGeneratorSection() {
    sessionStorage.removeItem(GENERATOR_ACCESS_KEY);
}

// Генерація PNG-іконки (512x512) для iOS / Android
(function generateHomeScreenAppIcon() {
    try {
        const size = 512;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const grad = ctx.createLinearGradient(0, 0, size, size);
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(1, '#1e293b');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);

        const glowLeft = ctx.createRadialGradient(185, 256, 10, 185, 256, 145);
        glowLeft.addColorStop(0, 'rgba(245, 158, 11, 0.28)');
        glowLeft.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = glowLeft;
        ctx.fillRect(0, 0, size, size);

        const glowRight = ctx.createRadialGradient(335, 268, 10, 335, 268, 140);
        glowRight.addColorStop(0, 'rgba(59, 130, 246, 0.30)');
        glowRight.addColorStop(1, 'rgba(59, 130, 246, 0)');
        ctx.fillStyle = glowRight;
        ctx.fillRect(0, 0, size, size);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(226, 110);
        ctx.lineTo(120, 276);
        ctx.lineTo(205, 276);
        ctx.lineTo(186, 402);
        ctx.lineTo(298, 236);
        ctx.lineTo(212, 236);
        ctx.closePath();
        ctx.fillStyle = '#f59e0b';
        ctx.fill();
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#fde68a';
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(350, 162);
        ctx.bezierCurveTo(378, 204, 412, 238, 412, 290);
        ctx.bezierCurveTo(412, 342, 374, 382, 326, 382);
        ctx.bezierCurveTo(278, 382, 242, 342, 242, 290);
        ctx.bezierCurveTo(242, 258, 258, 228, 280, 206);
        ctx.bezierCurveTo(278, 230, 290, 248, 306, 254);
        ctx.bezierCurveTo(302, 218, 320, 186, 350, 162);
        ctx.closePath();
        ctx.fillStyle = '#3b82f6';
        ctx.fill();
        ctx.lineWidth = 8;
        ctx.strokeStyle = '#bfdbfe';
        ctx.lineJoin = 'round';
        ctx.stroke();
        ctx.restore();

        const pngDataUrl = canvas.toDataURL('image/png');
        const appleLink = document.getElementById('appleTouchIconLink');
        if (appleLink) appleLink.href = pngDataUrl;

        const manifest = {
            name: "Технічний облік: Генератори та Балони",
            short_name: "ТехОблік",
            start_url: "index.html",
            display: "standalone",
            background_color: "#f1f5f9",
            theme_color: "#f1f5f9",
            icons: [{ src: pngDataUrl, sizes: "512x512", type: "image/png", purpose: "any maskable" }]
        };
        const manifestBlob = new Blob([JSON.stringify(manifest)], { type: 'application/manifest+json' });
        const manifestLink = document.createElement('link');
        manifestLink.rel = 'manifest';
        manifestLink.href = URL.createObjectURL(manifestBlob);
        document.head.appendChild(manifestLink);
    } catch (e) {
        console.warn("Не вдалося згенерувати PNG-іконку:", e);
    }
})();

// Спільні хелпери для Firebase REST API
async function fbGet(path) {
    const res = await fetch(`${DB_BASE_URL}/${path}.json?t=${Date.now()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    return res.json();
}

async function fbPut(path, data) {
    const res = await fetch(`${DB_BASE_URL}/${path}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
}

async function fbPatch(path, data) {
    const res = await fetch(`${DB_BASE_URL}/${path}.json`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
}

async function fbPost(path, data) {
    const res = await fetch(`${DB_BASE_URL}/${path}.json`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.json();
}

async function fbDelete(path) {
    const res = await fetch(`${DB_BASE_URL}/${path}.json`, { method: 'DELETE' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return true;
}

// Спільна робота з модалками та сповіщеннями
function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('hidden');
    el.classList.add('flex');
    if (typeof lucide !== 'undefined') lucide.createIcons();
}

function closeModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add('hidden');
    el.classList.remove('flex');
}

function showToast(msg, type = "success") {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const el = document.createElement('div');
    const bg = type === "error" ? "bg-red-600 border-red-700" : "bg-slate-900 border-slate-700";
    el.className = `${bg} text-white border px-4 py-3 rounded-2xl shadow-xl text-xs font-bold pointer-events-auto transition-opacity`;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(() => {
        el.style.opacity = '0';
        setTimeout(() => el.remove(), 300);
    }, 3500);
}

function setSyncStatus(state) {
    const dot = document.getElementById('syncDot');
    const text = document.getElementById('syncText');
    if (!dot || !text) return;
    if (state === 'online') {
        dot.className = "w-2 h-2 rounded-full bg-emerald-500 shrink-0";
        text.className = "text-emerald-700 font-bold truncate";
        text.textContent = "Онлайн • Синхронізовано";
    } else {
        dot.className = "w-2 h-2 rounded-full bg-red-500 animate-ping shrink-0";
        text.className = "text-red-600 font-bold truncate";
        text.textContent = "Помилка синхронізації";
    }
}

// Спільні утиліти розрахунків та форматування
function getGenOilSpecs(loc) {
    const rawLimit = Number(loc && loc.oilLimitHours);
    const limitHours = rawLimit > 0 ? rawLimit : DEFAULT_OIL_LIMIT_HOURS;
    const rawWarn = Number(loc && loc.oilWarnHours);
    const warnHours = (rawWarn > 0 && rawWarn < limitHours)
        ? rawWarn
        : Number((limitHours * 0.8).toFixed(1));
    return { limitHours, warnHours };
}

function getGenLocationGroup(loc) {
    if (loc && (loc.group === 'kyiv' || loc.group === 'other')) return loc.group;
    const nameLower = ((loc && loc.name) || '').toLowerCase();
    const kyivKeywords = ['київ', 'драгоманов', 'варшавськ', 'манхеттен', 'паладіум', 'позняк', 'осокорк', 'оболон', 'печерськ'];
    return kyivKeywords.some(kw => nameLower.includes(kw)) ? 'kyiv' : 'other';
}

function getCylObjectGroup(obj) {
    if (obj && (obj.group === 'kyiv' || obj.group === 'other')) return obj.group;
    const nameLower = ((obj && obj.name) || '').toLowerCase();
    return nameLower.includes('київ') ? 'kyiv' : 'other';
}

function getCylinderSpecs(cyl) {
    const vol = Number(cyl && cyl.volumeLiters);
    const tare = Number(cyl && cyl.tareWeightKg);
    const maxPct = Number(cyl && cyl.maxFillPercent);
    const density = Number(cyl && cyl.gasDensity);
    return {
        volumeLiters: vol > 0 ? vol : DEFAULT_CYL_SPECS.volumeLiters,
        tareWeightKg: tare >= 0 && !Number.isNaN(tare) ? tare : DEFAULT_CYL_SPECS.tareWeightKg,
        maxFillPercent: maxPct > 0 && maxPct <= 100 ? maxPct : DEFAULT_CYL_SPECS.maxFillPercent,
        gasDensity: density > 0 ? density : DEFAULT_CYL_SPECS.gasDensity
    };
}

function normalizeChecks(rawChecks) {
    const arr = Array.isArray(rawChecks) ? rawChecks : [];
    return Array.from({ length: MAX_CYLINDER_FILLS }, (_, i) => Boolean(arr[i]));
}

function normalizeCheckDates(rawDates) {
    const arr = Array.isArray(rawDates) ? rawDates : [];
    return Array.from({ length: MAX_CYLINDER_FILLS }, (_, i) => (typeof arr[i] === 'string' ? arr[i] : ''));
}

function countCheckedFills(rawChecks) {
    return normalizeChecks(rawChecks).filter(Boolean).length;
}

function formatHMS(ms) {
    const totalSec = Math.floor(ms / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatDurationShort(hoursFloat) {
    const totalMins = Math.round(hoursFloat * 60);
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    if (h === 0) return `${m} хв`;
    if (m === 0) return `${h} год`;
    return `${h} год ${m} хв`;
}

function formatTimeOnly(ts) {
    return new Date(ts).toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit' });
}

function formatDateOnly(ts) {
    return new Date(ts).toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit' });
}

function formatDateWithYear(ts) {
    return new Date(ts).toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit', year: '2-digit' });
}

function formatDateTime(ts) {
    return `${formatDateOnly(ts)} о ${formatTimeOnly(ts)}`;
}

function formatFullDateTime(ts) {
    const d = new Date(ts).toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit', year: 'numeric' });
    return `${d} ${formatTimeOnly(ts)}`;
}

function pluralizeRecords(n) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return 'запис';
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return 'записи';
    return 'записів';
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
}

// Автоматичне підставлення версії та ініціалізація іконок
document.addEventListener('DOMContentLoaded', () => {
    const versionBadge = document.getElementById('appVersionBadge');
    if (versionBadge) versionBadge.textContent = `ТехОблік • ${APP_VERSION}`;
    if (typeof lucide !== 'undefined') lucide.createIcons();
});

// Відправка сповіщень у Telegram через захищений проксі Google Apps Script (токен приховано)
const TG_PROXY_URL = "https://script.google.com/macros/s/AKfycbz7hlKlizKg_iYWG8gVD7UO8JcTK-uTZ6bKTbABhRJ59WwFLXOwp7nVeBASHs_idGNf/exec";

function sendTelegramNotify(message) {
    if (!TG_PROXY_URL || !message) return;
    try {
        const form = new URLSearchParams();
        form.append("text", message);
        fetch(TG_PROXY_URL, {
            method: "POST",
            mode: "no-cors",
            body: form
        }).catch(err => console.warn("Не вдалося надіслати сповіщення в Telegram:", err));
    } catch (err) {
        console.warn("Помилка відправки сповіщення в Telegram:", err);
    }
}
