/**
 * Parallel Dimension M.3 — Passcode Helper (Auto Slashed-Zero Font + 1-Click Copy Button)
 * วิธีใช้: อัปโหลดไฟล์นี้ไว้ที่หน้าหลัก GitHub แล้วเพิ่ม 1 บรรทัดก่อนปิด </body> ในหน้าใบงาน/บอส/ข้อสอบ:
 *   <script src="passcode_helper.js"></script>
 */
(function () {
    "use strict";

    var PASSCODE_EXACT = /^((?:U(?:10|[1-9])[1-4]|V(?:10|0?[1-9])|EX(?:10|[1-9]))-[0-9A-F]{3,10})$/i;
    var PASSCODE_INLINE = /\b((?:U(?:10|[1-9])[1-4]|V(?:10|0?[1-9])|EX(?:10|[1-9]))-[0-9A-F]{3,10})\b/i;
    var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, INPUT: 1, TEXTAREA: 1, BUTTON: 1, SELECT: 1, OPTION: 1, CODE_BTN: 1 };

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
                "  font-family: 'Prompt', sans-serif;",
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
                "  font-family: 'Prompt', sans-serif;",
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
                "  font-family: 'Prompt', sans-serif;",
                "  font-size: 13px;",
                "  font-weight: 600;",
                "  box-shadow: 0 10px 30px rgba(0,0,0,0.6);",
                "  pointer-events: none;",
                "}"
            ].join("\n");
            document.head.appendChild(style);
        }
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
        if (el.closest && el.closest(".pd-copy-wrap")) return null;
        if (el.children && el.children.length > 0) return null;

        var raw = (el.textContent || "").trim();
        if (!raw || raw.length > 40) return null;

        var exact = raw.match(PASSCODE_EXACT);
        if (exact) return exact[1].toUpperCase();

        // รองรับกรณีมีคำนำหน้าสั้นๆ เช่น "รหัสลับ: V01-2F6B1"
        var inline = raw.match(PASSCODE_INLINE);
        if (inline && raw.length <= 28) return inline[1].toUpperCase();

        return null;
    }

    function attachCopyButton(el, code) {
        el.classList.add("pd-slashed-code");
        el.setAttribute("data-pd-code", code);

        // เก็บรหัสล่าสุดไว้ใน localStorage ทันทีที่รหัสปรากฏ (เผื่อนักเรียนไม่กดคัดลอกก็ยังมีปุ่มกดวางหน้าหลัก)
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

        // เผื่อหน้าเว็บเปลี่ยนแค่ class hidden หลังโหลดข้อมูล API เสร็จ
        setInterval(scanPasscodes, 1200);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
