/**
 * Parallel Dimension M.3 — Passcode Helper v2
 * 1) Auto Slashed-Zero Font + 1-Click Copy Button + LocalStorage Auto-Paste
 * 2) Auto Mission Gatekeeper: เช็กสถานะ OPEN / CLOSED จาก Google Sheets (Missions) อัตโนมัติ
 *    หากครูกดปิดด่าน/ปิดบทเรียน จะขึ้นม่านล็อก "⛔ ปิดรับคะแนนแล้ว" ทันที กันการเข้าลิงก์ตรงทุกหน้า!
 */
(function () {
    "use strict";

    var DEFAULT_API_URL = "https://script.google.com/macros/s/AKfycbweNroAFDw4bgPOEp5KCDdtFIBZe5bzX0Xzw8H6tzXCQcZcXFu8qDGTjIdZVhR4xSUw5Q/exec";
    var PASSCODE_EXACT = /^((?:U(?:10|[1-9])[1-4]|V(?:10|0?[1-9])|EX(?:10|[1-9]))-[0-9A-F]{3,10})$/i;
    var PASSCODE_INLINE = /\b((?:U(?:10|[1-9])[1-4]|V(?:10|0?[1-9])|EX(?:10|[1-9]))-[0-9A-F]{3,10})\b/i;
    var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, INPUT: 1, TEXTAREA: 1, BUTTON: 1, SELECT: 1, OPTION: 1, CODE_BTN: 1 };

    var FILENAME_TO_MISSION = {
        "m3_mission_1_1.html": "M01", "m3_mission_1_2.html": "M02", "m3_mission_1_3.html": "M03",
        "m3_mission_2_1.html": "M04", "m3_mission_2_2.html": "M05", "m3_mission_2_3.html": "M06", "m3_mission_2_4.html": "M07",
        "m3_mission_3_1.html": "M08", "m3_mission_3_2.html": "M09", "m3_mission_3_3.html": "M10", "m3_mission_3_4.html": "M11",
        "m3_mission_4_1.html": "M12", "m3_mission_4_2.html": "M13", "m3_mission_4_3.html": "M14", "m3_mission_4_4.html": "M15",
        "m3_mission_5_1.html": "M16", "m3_mission_5_2.html": "M17", "m3_mission_5_3.html": "M18", "m3_mission_5_4.html": "M19",
        "voice_lab_m3_u1.html": "V01", "voice_lab_m3_u2.html": "V02", "voice_lab_m3_u3.html": "V03",
        "voice_lab_m3_u4.html": "V04", "voice_lab_m3_u5.html": "V05",
        "unit1_exam.html": "EXAM_U1", "unit2_exam.html": "EXAM_U2", "unit3_exam.html": "EXAM_U3",
        "unit4_exam.html": "EXAM_U4", "unit5_exam.html": "EXAM_U5"
    };

    function detectCurrentMissionId() {
        try {
            if (typeof THIS_MISSION_ID !== "undefined" && THIS_MISSION_ID) {
                return String(THIS_MISSION_ID).trim();
            }
        } catch (e) {}
        try {
            var path = (window.location.pathname || "").toLowerCase();
            var fname = path.substring(path.lastIndexOf("/") + 1);
            if (FILENAME_TO_MISSION[fname]) return FILENAME_TO_MISSION[fname];
        } catch (e) {}
        return "";
    }

    function detectApiUrl() {
        try {
            if (typeof API_URL !== "undefined" && API_URL) return String(API_URL).trim();
        } catch (e) {}
        return DEFAULT_API_URL;
    }

    function injectAssets() {
        if (!document.getElementById("pd-jetbrains-font")) {
            var link = document.createElement("link");
            link.id = "pd-jetbrains-font";
            link.rel = "stylesheet";
            link.href = "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@600;700;800&display=swap";
            document.head.appendChild(link);
        }
        if (!document.getElementById("pd-passcode-helper-css")) {
            var style = document.createElement("style");
            style.id = "pd-passcode-helper-css";
            style.textContent = [
                ".pd-slashed-code {",
                "  font-family: 'JetBrains Mono', monospace !important;",
                "  font-variant-numeric: slashed-zero !important;",
                "  letter-spacing: 0.08em !important;",
                "  user-select: all !important;",
                "  -webkit-user-select: all !important;",
                "}",
                ".pd-copy-wrap {",
                "  display: flex;",
                "  flex-direction: column;",
                "  align-items: center;",
                "  gap: 6px;",
                "  margin-top: 10px;",
                "}",
                ".pd-copy-btn {",
                "  display: inline-flex;",
                "  align-items: center;",
                "  justify-content: center;",
                "  gap: 6px;",
                "  padding: 9px 18px;",
                "  border-radius: 12px;",
                "  border: 1px solid rgba(56, 189, 248, 0.55);",
                "  background: linear-gradient(90deg, #0284c7, #7e22ce);",
                "  color: #ffffff;",
                "  font-family: 'Prompt', 'Kanit', sans-serif;",
                "  font-size: 13px;",
                "  font-weight: 700;",
                "  cursor: pointer;",
                "  box-shadow: 0 4px 16px rgba(56, 189, 248, 0.3);",
                "  transition: all 0.2s ease;",
                "}",
                ".pd-copy-btn:hover {",
                "  filter: brightness(1.12);",
                "  transform: translateY(-1px);",
                "}",
                ".pd-copy-btn.copied {",
                "  background: linear-gradient(90deg, #059669, #10b981);",
                "  border-color: rgba(110, 231, 183, 0.8);",
                "  box-shadow: 0 4px 16px rgba(16, 185, 129, 0.4);",
                "}",
                ".pd-copy-hint {",
                "  font-family: 'Prompt', 'Kanit', sans-serif;",
                "  font-size: 11px;",
                "  color: #94a3b8;",
                "}",
                ".pd-helper-toast {",
                "  position: fixed;",
                "  bottom: 20px;",
                "  left: 50%;",
                "  transform: translateX(-50%);",
                "  z-index: 99999;",
                "  padding: 10px 18px;",
                "  border-radius: 14px;",
                "  background: rgba(13, 9, 29, 0.96);",
                "  border: 1px solid rgba(52, 211, 153, 0.7);",
                "  color: #d1fae5;",
                "  font-family: 'Prompt', 'Kanit', sans-serif;",
                "  font-size: 13px;",
                "  font-weight: 600;",
                "  box-shadow: 0 10px 30px rgba(0,0,0,0.6);",
                "  pointer-events: none;",
                "}",
                "#pd-closed-gate-overlay {",
                "  position: fixed;",
                "  inset: 0;",
                "  z-index: 2147483640;",
                "  background: rgba(7, 5, 16, 0.97);",
                "  backdrop-filter: blur(12px);",
                "  display: flex;",
                "  align-items: center;",
                "  justify-content: center;",
                "  padding: 20px;",
                "  font-family: 'Prompt', 'Kanit', sans-serif;",
                "  color: #f8fafc;",
                "}",
                ".pd-closed-card {",
                "  width: 100%;",
                "  max-width: 460px;",
                "  background: linear-gradient(145deg, rgba(28, 12, 34, 0.96), rgba(13, 9, 29, 0.98));",
                "  border: 1.5px solid rgba(244, 63, 94, 0.65);",
                "  border-radius: 24px;",
                "  padding: 32px 24px;",
                "  text-align: center;",
                "  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.75), 0 0 35px rgba(244, 63, 94, 0.2);",
                "}",
                ".pd-closed-btn {",
                "  display: inline-flex;",
                "  align-items: center;",
                "  justify-content: center;",
                "  gap: 8px;",
                "  width: 100%;",
                "  margin-top: 20px;",
                "  padding: 13px 20px;",
                "  border-radius: 14px;",
                "  background: linear-gradient(90deg, #9333ea, #0284c7);",
                "  color: #ffffff !important;",
                "  text-decoration: none !important;",
                "  font-weight: 700;",
                "  font-size: 14px;",
                "  box-shadow: 0 6px 20px rgba(147, 51, 234, 0.4);",
                "}"
            ].join("\n");
            document.head.appendChild(style);
        }
    }

    function showClosedOverlay(missionId, title) {
        if (document.getElementById("pd-closed-gate-overlay")) return;
        try {
            document.querySelectorAll("audio, video").forEach(function (m) {
                try { m.pause(); } catch (e) {}
            });
        } catch (e) {}

        var overlay = document.createElement("div");
        overlay.id = "pd-closed-gate-overlay";
        var safeId = String(missionId || "").replace(/</g, "&lt;");
        var safeTitle = String(title || missionId || "").replace(/</g, "&lt;");
        overlay.innerHTML = [
            '<div class="pd-closed-card">',
            '  <div style="font-size:56px;margin-bottom:12px;">⛔</div>',
            '  <div style="font-family:Orbitron,sans-serif;font-size:22px;font-weight:900;color:#fb7185;letter-spacing:1.5px;margin-bottom:6px;">MISSION CLOSED</div>',
            '  <div style="display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(244,63,94,0.18);border:1px solid rgba(244,63,94,0.5);color:#fda4af;font-size:12px;font-weight:700;margin-bottom:14px;">' + safeId + (safeTitle && safeTitle !== safeId ? ' : ' + safeTitle : '') + '</div>',
            '  <p style="font-size:14px;color:#e2e8f0;line-height:1.7;margin:0 0 8px;">หมดเขตเข้าทำและส่งคะแนนในรอบนี้แล้วครับ</p>',
            '  <p style="font-size:12px;color:#94a3b8;line-height:1.6;margin:0;">หากมีเหตุจำเป็นหรือต้องการขอส่งซ่อม กรุณาติดต่อครูผู้สอนโดยตรง</p>',
            '  <a href="index.html" class="pd-closed-btn">🏠 กลับหน้าหลัก (Dashboard)</a>',
            '</div>'
        ].join("\n");
        document.body.appendChild(overlay);
        document.body.style.overflow = "hidden";
    }

    function checkMissionClosedGate() {
        var mId = detectCurrentMissionId();
        if (!mId) return;
        var apiUrl = detectApiUrl();
        if (!apiUrl || typeof fetch === "undefined") return;

        fetch(apiUrl, {
            method: "POST",
            body: JSON.stringify({
                action: "checkMissionStatus",
                missionId: mId
            })
        })
        .then(function (r) { return r.json(); })
        .then(function (res) {
            if (res && res.status === "success" && res.isClosed === true) {
                showClosedOverlay(mId, res.title || mId);
            }
        })
        .catch(function () {});
    }

    function showMiniToast(text) {
        var old = document.getElementById("pd-helper-toast-el");
        if (old) old.remove();
        var el = document.createElement("div");
        el.id = "pd-helper-toast-el";
        el.className = "pd-helper-toast";
        el.textContent = text;
        document.body.appendChild(el);
        setTimeout(function () {
            if (el && el.parentNode) el.parentNode.removeChild(el);
        }, 2600);
    }

    function saveCodeToSharedStorage(code) {
        try {
            localStorage.setItem("pd_m3_last_copied_code", JSON.stringify({
                code: code,
                ts: Date.now()
            }));
        } catch (e) {}
    }

    function copyTextSafe(text, callback) {
        saveCodeToSharedStorage(text);

        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(function () {
                callback(true);
            }).catch(function () {
                fallbackCopy(text, callback);
            });
        } else {
            fallbackCopy(text, callback);
        }
    }

    function fallbackCopy(text, callback) {
        try {
            var ta = document.createElement("textarea");
            ta.value = text;
            ta.setAttribute("readonly", "");
            ta.style.position = "fixed";
            ta.style.top = "-9999px";
            ta.style.left = "-9999px";
            ta.style.userSelect = "text";
            ta.style.webkitUserSelect = "text";
            document.body.appendChild(ta);
            ta.focus();
            ta.select();
            ta.setSelectionRange(0, text.length);
            var ok = document.execCommand("copy");
            document.body.removeChild(ta);
            callback(ok);
        } catch (e) {
            callback(false);
        }
    }

    function extractPasscode(el) {
        if (!el || el.nodeType !== 1) return null;
        if (SKIP_TAGS[el.tagName]) return null;
        if (el.closest && (el.closest(".pd-copy-wrap") || el.closest("#pd-closed-gate-overlay"))) return null;
        if (el.children && el.children.length > 0) return null;

        var raw = (el.textContent || "").trim();
        if (!raw || raw.length > 40) return null;

        var exact = raw.match(PASSCODE_EXACT);
        if (exact) return exact[1].toUpperCase();

        var inline = raw.match(PASSCODE_INLINE);
        if (inline && raw.length <= 28) return inline[1].toUpperCase();

        return null;
    }

    function attachCopyButton(el, code) {
        el.classList.add("pd-slashed-code");
        el.setAttribute("data-pd-code", code);

        saveCodeToSharedStorage(code);

        var next = el.nextElementSibling;
        if (next && next.classList.contains("pd-copy-wrap")) {
            var existingBtn = next.querySelector(".pd-copy-btn");
            if (existingBtn) existingBtn.setAttribute("data-code", code);
            return;
        }

        var wrap = document.createElement("div");
        wrap.className = "pd-copy-wrap";

        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "pd-copy-btn";
        btn.setAttribute("data-code", code);
        btn.innerHTML = "📋 คัดลอกรหัสไปวางหน้าหลัก";

        btn.addEventListener("click", function () {
            var currentCode = el.getAttribute("data-pd-code") || btn.getAttribute("data-code") || code;
            copyTextSafe(currentCode, function () {
                btn.classList.add("copied");
                btn.innerHTML = "✅ คัดลอกรหัส " + currentCode + " แล้ว!";
                showMiniToast("✅ คัดลอกรหัส " + currentCode + " แล้ว! กลับไปกดปุ่มวางที่หน้าหลักได้เลย");
                setTimeout(function () {
                    btn.classList.remove("copied");
                    btn.innerHTML = "📋 คัดลอกรหัสไปวางหน้าหลัก";
                }, 2800);
            });
        });

        var hint = document.createElement("div");
        hint.className = "pd-copy-hint";
        hint.textContent = "ฟอนต์แยกเลข 0 (มีขีดเฉียง) กับตัว D ชัดเจนแล้ว";

        wrap.appendChild(btn);
        wrap.appendChild(hint);

        if (el.parentNode) {
            el.parentNode.insertBefore(wrap, el.nextSibling);
        }
    }

    function scanPasscodes() {
        if (!document.body) return;
        var all = document.body.querySelectorAll("div, span, p, h1, h2, h3, h4, strong, b, code, pre");
        for (var i = 0; i < all.length; i++) {
            var el = all[i];
            var code = extractPasscode(el);
            if (code) {
                attachCopyButton(el, code);
            }
        }
    }

    function init() {
        injectAssets();
        checkMissionClosedGate();
        scanPasscodes();

        if (typeof MutationObserver !== "undefined" && document.body) {
            var timer = null;
            var observer = new MutationObserver(function () {
                if (timer) return;
                timer = setTimeout(function () {
                    timer = null;
                    scanPasscodes();
                }, 150);
            });
            observer.observe(document.body, {
                childList: true,
                subtree: true,
                characterData: true
            });
        }

        setInterval(scanPasscodes, 1200);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
