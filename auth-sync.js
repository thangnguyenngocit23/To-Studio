// auth-sync.js — Đồng bộ 100% logic mật khẩu, khóa 30s (to_studio_login_lock_state_v1), OTP (#026), Social (#402) & Hồ Sơ từ Web_Test.html
(function () {
    const syncChannel = 'BroadcastChannel' in window ? new BroadcastChannel('to_studio_sync') : null;
    function notifySync(type = 'auth_changed') {
        window.dispatchEvent(new CustomEvent('to_studio:sync', { detail: { type } }));
        if (syncChannel) {
            try { syncChannel.postMessage({ type }); } catch (_) { }
        }
    }
    if (!document.querySelector('script[src*="accounts.google.com/gsi/client"]')) {
        const gsi = document.createElement('script');
        gsi.src = 'https://accounts.google.com/gsi/client';
        gsi.async = true;
        gsi.defer = true;
        document.head.appendChild(gsi);
    }
    if (!window.emailjs) {
        const ejs = document.createElement('script');
        ejs.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js';
        document.head.appendChild(ejs);
    }

    const styleEl = document.createElement('style');
    styleEl.textContent = `
        #toast, .toast {
            position: fixed !important; bottom: 24px !important; left: 50% !important; right: auto !important;
            transform: translate(-50%, 16px) !important; background: var(--ink) !important; color: var(--ground) !important;
            border: 1px solid var(--line) !important; padding: 12px 22px !important; border-radius: 999px !important;
            font-family: inherit !important; font-size: 14px !important; font-weight: 600 !important;
            box-shadow: 0 14px 34px -8px rgba(10, 15, 29, 0.38) !important; opacity: 0 !important;
            pointer-events: none !important; transition: opacity 0.24s ease, transform 0.24s cubic-bezier(0.16, 1, 0.3, 1) !important;
            z-index: 999 !important; max-width: min(92vw, 520px) !important; text-align: center !important; white-space: nowrap !important;
        }
        #toast.show, .toast.show, #toast.visible, .toast.visible { opacity: 1 !important; transform: translate(-50%, 0) !important; }
        [data-theme="dark"] #toast, [data-theme="dark"] .toast {
            background: #F4F0E8 !important; color: #13141C !important; border-color: rgba(255, 255, 255, 0.16) !important;
        }

        header nav .user-btn, #user-account-btn {
            display: inline-flex !important; align-items: center !important; justify-content: center !important; gap: 8px !important;
            height: 38px !important; min-height: 38px !important; max-height: 38px !important; padding: 0 16px !important;
            border: 1.5px solid #14224B !important; border-radius: 4px !important; background: #F5F3EF !important;
            color: #14224B !important; font-family: inherit !important; font-size: 14px !important; font-weight: 600 !important;
            line-height: 1 !important; align-self: center !important; cursor: pointer !important;
            transition: background .15s, border-color .15s, opacity .15s !important;
        }
        header nav .user-btn:hover, #user-account-btn:hover { background: #EAE5DC !important; border-color: #14224B !important; }
        [data-theme="dark"] header nav .user-btn, [data-theme="dark"] #user-account-btn {
            background: #F5F3EF !important; color: #14224B !important; border-color: #F5F3EF !important;
        }
        [data-theme="dark"] header nav .user-btn:hover, [data-theme="dark"] #user-account-btn:hover {
            background: #E2DDD3 !important; border-color: #E2DDD3 !important;
        }

        /* ── Welcome / Auth Modal (Gốc từ Web_Test.html) ── */
        #auth-overlay {
            display: none; position: fixed; inset: 0; background: rgba(10, 12, 20, .68);
            backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
            z-index: 300; padding: 20px; overflow-y: auto; align-items: center; justify-content: center;
        }
        #auth-overlay.open { display: flex; }

        .auth-modal {
            --u244-surface: #FFFFFF; --u244-surface-2: #F5F3EF; --u244-ink: #16151B;
            --u244-ink-2: #57535F; --u244-ink-3: #8E8A97; --u244-line: rgba(22, 21, 27, .11);
            --u244-accent: #6A57F2;
            width: min(860px, 100%); background: var(--u244-surface); border: 0; border-radius: 32px;
            display: grid; grid-template-columns: 0.95fr 1.15fr; position: relative; margin: auto; overflow: hidden;
            box-shadow: 0 0 0 1px var(--u244-line), 0 32px 64px -24px rgba(15, 22, 41, .45);
            animation: authFadeIn .34s cubic-bezier(.16, 1, .3, 1); color: var(--u244-ink);
        }
        [data-theme="dark"] .auth-modal {
            --u244-surface: #13141C; --u244-surface-2: #1A1B25; --u244-ink: #F4F0E8;
            --u244-ink-2: rgba(244, 240, 232, .72); --u244-ink-3: rgba(244, 240, 232, .45);
            --u244-line: rgba(255, 255, 255, .09); --u244-accent: #B7A4FF;
            box-shadow: 0 0 0 1px rgba(255, 255, 255, .1), 0 32px 64px -20px rgba(0, 0, 0, .82);
        }
        @keyframes authFadeIn { from { opacity: 0; transform: translateY(18px) scale(.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
        @keyframes u244-sh { 20%, 60% { transform: translateX(-5px); } 40%, 80% { transform: translateX(5px); } }

        .auth-visual {
            background: #14224B; color: #EEF1F8; padding: 36px 30px;
            display: flex; flex-direction: column; justify-content: space-between; gap: 20px; position: relative;
        }
        [data-theme="dark"] .auth-visual { background: #0D0E14; border-right: 1px solid rgba(255, 255, 255, .07); }
        .auth-visual-top .logo { color: #EEF1F8; font-size: 26px; }
        .auth-visual-arch {
            width: 100%; max-width: 210px; aspect-ratio: 4 / 5; margin: 4px auto;
            border-radius: 130px 130px 16px 16px; overflow: hidden;
            border: 1.5px solid rgba(227, 174, 63, .45); box-shadow: 0 16px 36px rgba(0, 0, 0, .3);
        }
        .auth-visual-arch img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .auth-perks {
            display: flex; flex-direction: column; gap: 7px; font-size: 12.5px; color: #CBD5E8;
            border-top: 1px solid rgba(255, 255, 255, .12); padding-top: 14px;
        }
        .auth-perks strong { color: var(--accent); font-weight: 700; letter-spacing: .06em; text-transform: uppercase; font-size: 11px; }

        .auth-panel {
            padding: 34px 34px 32px; display: flex; flex-direction: column; gap: 16px;
            position: relative; background: var(--u244-surface);
        }
        .auth-close {
            position: absolute; top: 20px; right: 20px; width: 34px; height: 34px; border-radius: 50%;
            display: flex; align-items: center; justify-content: center; border: 0;
            background: var(--u244-surface-2); box-shadow: inset 0 0 0 1px var(--u244-line);
            color: var(--u244-ink-2); font-size: 14px; cursor: pointer; transition: background .2s, color .2s, transform .2s;
        }
        .auth-close:hover { color: var(--u244-ink); transform: scale(1.06); }
        .auth-tabs {
            display: inline-flex; align-self: flex-start; gap: 4px; padding: 4px; border-radius: 14px;
            background: var(--u244-surface-2); box-shadow: inset 0 0 0 1px var(--u244-line);
        }
        .auth-tab {
            padding: 7px 16px; border: 0; border-radius: 10px; background: transparent;
            color: var(--u244-ink-3); font-family: var(--body); font-size: 13px; font-weight: 700;
            cursor: pointer; transition: background .2s, color .2s, box-shadow .2s;
        }
        .auth-tab.active {
            background: var(--u244-surface); color: var(--u244-ink);
            box-shadow: 0 2px 6px rgba(0, 0, 0, .08), 0 0 0 1px var(--u244-line);
        }
        .auth-header-block { display: flex; flex-direction: column; gap: 3px; }
        .auth-title { margin: 0; font-family: var(--display); font-size: 24px; font-weight: 800; letter-spacing: -.03em; color: var(--u244-ink); }
        .auth-subtitle { margin: 0; font-size: 12.5px; font-weight: 500; line-height: 1.5; color: var(--u244-ink-3); }

        /* Error summary banner */
        .u244-sm { display: grid; grid-template-rows: 0fr; margin-top: 0; transition: grid-template-rows .4s cubic-bezier(.3, 1, .4, 1), margin .4s; }
        .u244-sm > div { min-height: 0; overflow: hidden; }
        .auth-form.is-err .u244-sm { grid-template-rows: 1fr; margin-bottom: 4px; }
        .u244-sb {
            padding: 11px 13px; border-radius: 13px;
            background: color-mix(in srgb, #E11D48 11%, transparent);
            box-shadow: inset 0 0 0 1px color-mix(in srgb, #E11D48 32%, transparent);
        }
        .u244-sb b { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 800; color: #E11D48; }
        [data-theme="dark"] .u244-sb b { color: #FF7D8C; }
        .u244-sb b i {
            width: 16px; height: 16px; border-radius: 50%; background: #E11D48; color: #fff;
            font-style: normal; font-size: 10px; font-weight: 900; display: grid; place-items: center; flex: none;
        }
        .u244-sb ul { margin: 6px 0 0; padding: 0 0 0 22px; font-size: 11.5px; font-weight: 650; color: var(--u244-ink-2); }
        .u244-sb li { margin-top: 2px; transition: opacity .25s; }
        .u244-sb li.is-fixed { opacity: .4; text-decoration: line-through; }
        .u244-sb a { color: #E11D48; text-underline-offset: 2px; cursor: pointer; }
        [data-theme="dark"] .u244-sb a { color: #FF7D8C; }

        .auth-form { display: flex; flex-direction: column; gap: 13px; }
        .auth-field { display: flex; flex-direction: column; gap: 0; }
        .auth-field label { display: block; font-size: 12px; font-weight: 700; letter-spacing: -.01em; color: var(--u244-ink-2); }
        .u244-bx { position: relative; margin-top: 6px; }
        .auth-field input {
            width: 100%; height: 44px; min-height: 44px; padding: 0 38px 0 13px; border: 0; border-radius: 12px;
            background: var(--u244-surface-2); box-shadow: inset 0 0 0 1.5px var(--u244-line);
            color: var(--u244-ink); font: inherit; font-size: 13.5px; font-weight: 600; outline: none;
            transition: box-shadow .2s, background .2s;
        }
        .auth-field input::placeholder { color: var(--u244-ink-3); font-weight: 500; }
        .auth-field input:focus { box-shadow: inset 0 0 0 2px var(--u244-accent); }
        .auth-field.is-bad input { box-shadow: inset 0 0 0 2px #E11D48; }
        .auth-field.is-good input { box-shadow: inset 0 0 0 1.5px color-mix(in srgb, #10B981 65%, transparent); }
        .auth-field.is-shake .u244-bx { animation: u244-sh .4s; }
        .u244-ok {
            position: absolute; right: 12px; top: 12px; width: 20px; height: 20px; border-radius: 50%;
            background: #10B981; transform: scale(0); pointer-events: none; transition: transform .35s cubic-bezier(.3, 1.7, .5, 1);
        }
        .u244-ok::after {
            content: ""; position: absolute; left: 7px; top: 4px; width: 4px; height: 8px;
            border: solid #fff; border-width: 0 2px 2px 0; transform: rotate(45deg);
        }
        .auth-field.is-good .u244-ok { transform: none; }
        .u244-ms { display: grid; grid-template-rows: 0fr; transition: grid-template-rows .3s cubic-bezier(.3, 1, .4, 1); }
        .u244-ms > div { min-height: 0; overflow: hidden; font-size: 11px; font-weight: 700; color: #E11D48; }
        [data-theme="dark"] .u244-ms > div { color: #FF7D8C; }
        .u244-ms > div > span { display: block; padding-top: 5px; }
        .auth-field.is-bad .u244-ms { grid-template-rows: 1fr; }

        .u244-ag {
            display: flex; align-items: center; gap: 9px; margin-top: 2px; padding: 0; border: 0;
            background: none; color: var(--u244-ink); font: inherit; font-size: 12px; font-weight: 650;
            cursor: pointer; text-align: left;
        }
        .u244-ag i {
            flex: none; width: 20px; height: 20px; border-radius: 6px; background: var(--u244-surface-2);
            box-shadow: inset 0 0 0 1.5px var(--u244-line); display: grid; place-items: center; transition: background .2s, box-shadow .2s;
        }
        .u244-ag[aria-checked="true"] i { background: var(--u244-accent); box-shadow: none; }
        .u244-ag[aria-checked="true"] i::after {
            content: ""; width: 4px; height: 8px; margin-top: -2px; border: solid #fff; border-width: 0 2px 2px 0; transform: rotate(45deg);
        }
        [data-theme="dark"] .u244-ag[aria-checked="true"] i::after { border-color: #0B0C12; }
        .u244-ag.is-bad i { box-shadow: inset 0 0 0 2px #E11D48; }
        .u244-ag.is-shake { animation: u244-sh .4s; }

        .auth-row-meta { display: flex; align-items: center; justify-content: space-between; font-size: 12.5px; color: var(--u244-ink-2); }
        .auth-row-meta a { color: var(--u244-ink); }
        .auth-back-link {
            display: inline-flex; align-items: center; gap: 6px; align-self: flex-start; padding: 0;
            border: 0; background: none; color: var(--u244-ink-2); font: inherit; font-size: 12.5px;
            font-weight: 700; cursor: pointer; transition: color .2s;
        }
        .auth-back-link:hover { color: var(--u244-ink); }

        /* ── Lucian Labs #026 OTP Verification ── */
        .u026-wrap {
            --ux-mint: #10B981; --ux-danger: #E11D48;
            --ux-accent-soft: color-mix(in srgb, var(--u244-accent) 16%, transparent);
            display: flex; flex-direction: column; align-items: center; text-align: center; padding: 6px 0 4px;
        }
        .u026-ic {
            width: 52px; height: 52px; border-radius: 16px; display: grid; place-items: center; color: #fff;
            background: linear-gradient(140deg, #5B8CFF, #8B6CFF); box-shadow: 0 12px 24px -12px rgba(91, 108, 255, .75);
            transition: background .5s cubic-bezier(.2, .8, .2, 1);
        }
        .u026-ic svg { width: 24px; height: 24px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
        .u026-wrap.is-ok .u026-ic { background: linear-gradient(140deg, #2FD8A8, #119C72); }
        .u026-t { margin: 14px 0 0; font-family: var(--display); font-size: 18px; font-weight: 800; letter-spacing: -.02em; color: var(--u244-ink); }
        .u026-s { margin: 5px 0 16px; font-size: 12.5px; color: var(--u244-ink-3); line-height: 1.45; }
        .u026-s b { color: var(--u244-ink); font-weight: 700; }
        .u026-row { position: relative; display: flex; align-items: center; justify-content: center; gap: 6px; }
        .u026-row i.sep { width: 8px; height: 2px; border-radius: 2px; background: var(--u244-line); }
        .u026-c {
            position: relative; width: 42px; height: 52px; border-radius: 13px; background: var(--u244-surface-2);
            box-shadow: inset 0 0 0 1.5px var(--u244-line); display: grid; place-items: center; overflow: hidden;
            font-size: 22px; font-weight: 800; font-variant-numeric: tabular-nums; color: var(--u244-ink);
            transition: box-shadow .25s, background-color .35s, color .35s, transform .4s cubic-bezier(.34, 1.45, .64, 1);
        }
        .u026-c span { display: block; animation: u026-in .35s cubic-bezier(.34, 1.45, .64, 1); }
        @keyframes u026-in { from { transform: translateY(65%); opacity: 0; } }
        .u026-c.cur { box-shadow: inset 0 0 0 2px var(--u244-accent), 0 0 0 3.5px var(--ux-accent-soft); }
        .u026-c.cur::after {
            content: ""; position: absolute; left: 50%; top: 14px; bottom: 14px; width: 2px; margin-left: -1px;
            border-radius: 1px; background: var(--u244-accent); animation: u026-blink 1s steps(1) infinite;
        }
        .u026-c.cur.has::after { display: none; }
        @keyframes u026-blink { 50% { opacity: 0; } }
        .u026-wrap.is-check .u026-c { animation: u026-wave .45s ease; animation-delay: calc(var(--i) * 55ms); }
        @keyframes u026-wave { 40% { transform: translateY(-7px); } }
        .u026-wrap.is-ok .u026-c {
            background: color-mix(in srgb, var(--ux-mint) 14%, var(--u244-surface));
            box-shadow: inset 0 0 0 2px var(--ux-mint); color: var(--ux-mint); transition-delay: calc(var(--i) * 45ms);
        }
        .u026-wrap.is-bad .u026-row { animation: u026-shake .42s ease; }
        .u026-wrap.is-bad .u026-c { box-shadow: inset 0 0 0 2px var(--ux-danger); color: var(--ux-danger); }
        @keyframes u026-shake { 20% { transform: translateX(-7px); } 40% { transform: translateX(6px); } 60% { transform: translateX(-4px); } 80% { transform: translateX(2px); } }
        .u026-real {
            position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; border: 0; padding: 0;
            font-size: 16px; cursor: text; caret-color: transparent; color: transparent; background: transparent;
        }
        .u026-real:focus-visible { outline: none; }
        .u026-msg { min-height: 18px; margin: 12px 0 4px; font-size: 12px; font-weight: 700; color: var(--u244-ink-3); transition: color .25s; }
        .u026-wrap.is-ok .u026-msg { color: #059669; }
        [data-theme="dark"] .u026-wrap.is-ok .u026-msg { color: #34D399; }
        .u026-wrap.is-bad .u026-msg { color: #E11D48; }
        [data-theme="dark"] .u026-wrap.is-bad .u026-msg { color: #FF7D8C; }
        .u026-demo-hint {
            display: inline-flex; align-items: center; gap: 6px; margin-top: 6px; padding: 5px 11px;
            border-radius: 999px; background: var(--u244-surface-2); box-shadow: inset 0 0 0 1px var(--u244-line);
            font-size: 11.5px; font-weight: 600; color: var(--u244-ink-2);
        }
        .u026-demo-hint b { color: var(--u244-accent); font-family: monospace; font-size: 12.5px; letter-spacing: .06em; }
        .u026-resend-btn {
            border: 0; background: none; padding: 0; color: var(--u244-accent); font: inherit;
            font-size: 12px; font-weight: 700; text-decoration: underline; text-underline-offset: 3px; cursor: pointer;
        }

        .auth-submit {
            display: flex; align-items: center; justify-content: center; gap: 7px; width: 100%;
            height: 48px; min-height: 48px; margin-top: 4px; border: 0; border-radius: 13px;
            background: var(--u244-ink); color: var(--u244-surface); font: inherit; font-size: 13.5px;
            font-weight: 800; letter-spacing: -.01em; cursor: pointer; transition: background .3s, transform .15s, opacity .2s;
        }
        .auth-submit:hover { opacity: .92; }
        .auth-submit:active { transform: scale(.985); }
        .auth-submit.is-done { background: #059669 !important; color: #FFFFFF !important; }

        .auth-divider {
            display: flex; align-items: center; gap: 12px; font-size: 11px; font-weight: 700;
            text-transform: uppercase; letter-spacing: .1em; color: var(--u244-ink-3);
        }
        .auth-divider::before, .auth-divider::after { content: ""; flex: 1; height: 1px; background: var(--u244-line); }
        .auth-guest-btn {
            height: 42px; min-height: 42px; border: 0; border-radius: 12px; background: var(--u244-surface-2);
            box-shadow: inset 0 0 0 1px var(--u244-line); color: var(--u244-ink-2); font: inherit;
            font-size: 13px; font-weight: 700; cursor: pointer; transition: background .2s, color .2s;
        }
        .auth-guest-btn:hover { color: var(--u244-ink); box-shadow: inset 0 0 0 1.5px var(--u244-ink-3); }

        /* ── Lockout 30s Screen (Gốc từ Web_Test.html .u067-lockout) ── */
        .u067-lockout {
            display: none; flex-direction: column; align-items: center; text-align: center;
            padding: 8px 0 4px; animation: authFadeIn .3s cubic-bezier(.16, 1, .3, 1);
        }
        .u067-lockout.is-active { display: flex; }
        .u067-dial { position: relative; width: 148px; height: 148px; flex: none; }
        .u067-dial > svg { position: absolute; inset: 0; width: 100%; height: 100%; transform: rotate(-90deg); }
        .u067-dial circle { fill: none; stroke-width: 8; }
        .u067-dial .t { stroke: var(--u244-line, #E2E6F0); }
        .u067-dial .p {
            stroke: #D97706; stroke-linecap: round; stroke-dasharray: 100;
            stroke-dashoffset: calc(100 - var(--p, 1) * 100); transition: stroke .4s;
        }
        .u067-lockout.is-open .u067-dial .p { stroke: #10B981; }
        .u067-ticks {
            position: absolute; inset: 14px; border-radius: 50%;
            background: repeating-conic-gradient(var(--u244-ink-3, #94A3B8) 0 1deg, transparent 1deg 15deg);
            opacity: .45;
            -webkit-mask: radial-gradient(circle, transparent 62%, #000 63%, #000 68%, transparent 69%);
            mask: radial-gradient(circle, transparent 62%, #000 63%, #000 68%, transparent 69%);
        }
        .u067-lock { position: absolute; left: 50%; top: 50%; width: 52px; height: 60px; margin: -34px 0 0 -26px; }
        .u067-lock svg { width: 100%; height: 100%; overflow: visible; }
        .u067-sh {
            fill: none; stroke: var(--u244-ink, #14224B); stroke-width: 6; stroke-linecap: round;
            transform-origin: 46px 30px; transition: transform .7s cubic-bezier(.34, 1.45, .64, 1);
        }
        .u067-lockout.is-open .u067-sh { transform: translateY(-8px) rotate(28deg); }
        .u067-bd { fill: var(--u244-ink, #14224B); transition: fill .4s; }
        .u067-lockout.is-open .u067-bd { fill: #10B981; }
        .u067-kh { fill: var(--u244-surface, #FFFFFF); }
        .u067-time {
            position: absolute; left: 0; right: 0; bottom: 24px; display: flex; justify-content: center;
            font-size: 14px; font-weight: 800; font-variant-numeric: tabular-nums; color: var(--u244-ink-2, #4B5775);
        }
        .u067-time span, .u067-time b { display: flex; flex-direction: column; height: 20px; overflow: hidden; font-weight: inherit; }
        .u067-time i { display: block; font-style: normal; line-height: 20px; transform: translateY(calc(var(--d) * -20px)); transition: transform .45s cubic-bezier(.34, 1.45, .64, 1); }
        .u067-time b { line-height: 20px; }
        .u067-t { position: relative; height: 28px; width: 100%; margin: 16px 0 6px; }
        .u067-t h3 { margin: 0; font-family: var(--display); font-size: 20px; font-weight: 800; letter-spacing: -.02em; color: var(--u244-ink, #14224B); }
        .u067-t > * { position: absolute; left: 0; right: 0; transition: opacity .35s, transform .5s cubic-bezier(.34, 1.45, .64, 1); }
        .u067-t .b { opacity: 0; transform: translateY(10px); }
        .u067-lockout.is-open .u067-t .a { opacity: 0; transform: translateY(-10px); }
        .u067-lockout.is-open .u067-t .b { opacity: 1; transform: none; }
        .u067-p { margin: 0 0 18px; font-size: 13px; line-height: 1.55; color: var(--u244-ink-2, #4B5775); }
        .u067-acts { display: flex; flex-direction: column; gap: 8px; width: 100%; }
        .u067-b {
            height: 46px; border: 0; border-radius: 14px; font: inherit; font-size: 14px; font-weight: 700;
            cursor: pointer; transition: transform .2s, background-color .35s, color .35s, opacity .25s;
        }
        .u067-b:active { transform: scale(.98); }
        .u067-in { background: var(--band, #E1E6F0); color: var(--u244-ink-3, #8E98B0); cursor: not-allowed; }
        .u067-in[aria-disabled="false"] { background: var(--ink, #14224B); color: var(--ground, #EFF1F4); cursor: pointer; }
        .u067-mail { background: transparent; box-shadow: inset 0 0 0 1.5px var(--u244-line, #C3CBDA); color: var(--u244-ink, #14224B); }
        .u067-mail:hover { background: var(--band, #E1E6F0); }

        /* ── Social Sign-in (Lucian Labs #402 từ Web_Test.html) ── */
        .u402 {
            --ux-ease: cubic-bezier(.2, .8, .2, 1); --ux-spring: cubic-bezier(.34, 1.45, .64, 1);
            position: relative; width: 100%; display: flex; flex-direction: column; align-items: center;
        }
        .u402-st { display: flex; flex-direction: column; gap: 8px; width: 100%; }
        .u402-b {
            --y: 0px; position: relative; isolation: isolate; width: 100%; height: 44px;
            display: flex; align-items: center; justify-content: center; padding: 0 42px;
            border: 0; border-radius: 12px; background: var(--bg); color: var(--fg);
            box-shadow: var(--bd, 0 0 0 0 transparent); font-family: inherit; font-size: 13.5px;
            font-weight: 700; letter-spacing: -.01em; white-space: nowrap; cursor: pointer;
            transform: translateY(var(--y)); transition: transform .6s var(--ux-spring), opacity .3s, box-shadow .3s var(--ux-ease);
            transition-delay: calc(var(--d, 0) * 50ms);
        }
        .u402-b::after {
            content: ""; position: absolute; inset: 0; z-index: -1; border-radius: inherit;
            background: var(--ov); opacity: 0; transition: opacity .2s;
        }
        .u402-b:hover { --y: -2px; box-shadow: var(--bd, 0 0 0 0 transparent), 0 10px 22px -12px var(--lift); }
        .u402-b:hover::after { opacity: 1; }
        .u402-b:active { transform: translateY(var(--y)) scale(.96, .93); transition-duration: .12s, .3s, .2s; transition-delay: 0s; }
        .u402-kakao { --bg: #FEE500; --fg: rgba(0, 0, 0, .85); --ov: rgba(0, 0, 0, .05); --lift: rgba(120, 100, 0, .55); }
        .u402-naver { --bg: #03C75A; --fg: #FFFFFF; --ov: rgba(0, 0, 0, .06); --lift: rgba(0, 110, 50, .6); }
        .u402-apple { --bg: #000000; --fg: #FFFFFF; --ov: rgba(255, 255, 255, .14); --lift: rgba(0, 0, 0, .55); }
        [data-theme="dark"] .u402-apple { --bg: #FFFFFF; --fg: #000000; --ov: rgba(0, 0, 0, .06); --lift: rgba(0, 0, 0, .9); }
        .u402-google { --bg: #FFFFFF; --fg: #1F1F1F; --ov: rgba(31, 31, 31, .05); --bd: inset 0 0 0 1px #747775; --lift: rgba(60, 64, 67, .45); }
        [data-theme="dark"] .u402-google { --bg: #1A1B25; --fg: #E3E3E3; --ov: rgba(227, 227, 227, .08); --bd: inset 0 0 0 1px #8E918F; --lift: rgba(0, 0, 0, .9); }
        .u402-ic { position: absolute; left: 15px; top: 50%; width: 19px; height: 19px; margin-top: -9.5px; display: grid; place-items: center; }
        .u402-ic svg { display: block; width: 19px; height: 19px; }
        .u402-naver .u402-ic svg { width: 13px; height: 13px; }
        .u402-lb { display: grid; place-items: center; }
        .u402-tx, .u402-ss { grid-area: 1 / 1; }
        .u402-tx { transition: opacity .2s, transform .45s var(--ux-spring), filter .3s; }
        .u402-ss {
            display: flex; align-items: center; gap: 8px; opacity: 0; transform: translateY(9px); filter: blur(2px);
            transition: opacity .2s, transform .45s var(--ux-spring), filter .3s;
        }
        .u402-ss i { position: relative; width: 16px; height: 16px; flex: none; }
        .u402-ss i::before {
            content: ""; position: absolute; inset: 0; border-radius: 50%; border: 2px solid currentColor;
            border-right-color: transparent; animation: u402-spin .7s linear infinite; transition: opacity .2s, transform .3s;
        }
        .u402-ss svg {
            position: absolute; inset: -1px; width: 18px; height: 18px; fill: none; stroke: currentColor;
            stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round;
        }
        .u402-ss svg path { stroke-dasharray: 16; stroke-dashoffset: 16; transition: stroke-dashoffset .4s var(--ux-ease) .1s; }
        .u402-ss em { display: grid; font-style: normal; }
        .u402-ss em span { grid-area: 1 / 1; transition: opacity .2s, transform .45s var(--ux-spring); }
        .u402-ss em span + span { opacity: 0; transform: translateY(8px); }
        @keyframes u402-spin { to { rotate: 360deg; } }
        .u402-b.is-busy .u402-tx, .u402-b.is-ok .u402-tx { opacity: 0; transform: translateY(-9px); filter: blur(2px); }
        .u402-b.is-busy .u402-ss, .u402-b.is-ok .u402-ss { opacity: 1; transform: none; filter: none; }
        .u402-b.is-ok .u402-ss i::before { opacity: 0; transform: scale(.4); }
        .u402-b.is-ok .u402-ss svg path { stroke-dashoffset: 0; }
        .u402-b.is-ok .u402-ss em span:first-child { opacity: 0; transform: translateY(-8px); }
        .u402-b.is-ok .u402-ss em span + span { opacity: 1; transform: none; }
        .u402-b.is-gone {
            opacity: 0; transform: translateY(var(--y)) scale(.9); pointer-events: none;
            transition: transform .5s var(--ux-ease), opacity .25s, box-shadow .3s; transition-delay: calc(var(--d, 0) * 45ms);
        }
        .u402-b.is-pick { z-index: 1; }
        .u402-live { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

        /* ── Shopee-style Account Profile Modal (Gốc từ Web_Test.html) ── */
        #profile-overlay {
            display: none; position: fixed; inset: 0; background: rgba(10, 12, 20, .72);
            backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
            z-index: 310; padding: 24px 16px; overflow-y: auto; align-items: flex-start; justify-content: center;
        }
        #profile-overlay.open { display: flex; }
        .acc-shell {
            width: min(1080px, 100%); margin: auto; display: grid; grid-template-columns: 220px 1fr; gap: 24px;
            color: var(--ink); animation: authFadeIn .28s cubic-bezier(.16, 1, .3, 1); position: relative;
        }
        .acc-sidebar {
            display: flex; flex-direction: column; gap: 18px; background: var(--surface); border-radius: 16px;
            padding: 22px 18px; box-shadow: 0 0 0 1px var(--line), 0 20px 44px -18px rgba(10, 15, 29, .45); align-self: start;
        }
        .acc-side-user { display: flex; align-items: center; gap: 12px; padding-bottom: 16px; border-bottom: 1px solid var(--line); }
        .acc-side-avatar {
            width: 48px; height: 48px; border-radius: 50%; background: var(--ink); color: var(--ground);
            font-family: var(--display); font-size: 19px; font-weight: 700;
            display: flex; align-items: center; justify-content: center; overflow: hidden; flex-shrink: 0;
        }
        .acc-side-avatar img, .acc-big-avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }
        .acc-side-name { font-weight: 700; font-size: 14.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 124px; }
        .acc-side-edit {
            font-size: 12.5px; color: var(--ink-soft); display: inline-flex; align-items: center; gap: 4px;
            margin-top: 3px; cursor: pointer; background: none; border: 0; padding: 0; font-family: inherit;
        }
        .acc-side-edit:hover { color: var(--ink); }
        .acc-nav { display: flex; flex-direction: column; gap: 6px; }
        .acc-nav-group-title { display: flex; align-items: center; gap: 9px; font-size: 14px; font-weight: 600; color: var(--ink); padding: 6px 4px; }
        .acc-nav-sub { display: flex; flex-direction: column; padding-left: 26px; gap: 2px; }
        .acc-nav-item {
            background: none; border: 0; text-align: left; font: inherit; font-size: 13.5px;
            color: var(--ink-soft); padding: 7px 8px; border-radius: 8px; cursor: pointer; transition: color .15s, background .15s;
        }
        .acc-nav-item:hover { color: var(--ink); background: var(--band); }
        .acc-nav-item.active { color: #EE4D2D; font-weight: 600; }
        [data-theme="dark"] .acc-nav-item.active { color: var(--accent); }
        .acc-nav-main-btn {
            display: flex; align-items: center; gap: 9px; background: none; border: 0; text-align: left;
            font: inherit; font-size: 14px; font-weight: 500; color: var(--ink); padding: 8px 4px; border-radius: 8px; cursor: pointer;
        }
        .acc-nav-main-btn:hover { background: var(--band); }
        .acc-nav-main-btn.active { color: #EE4D2D; font-weight: 600; }
        [data-theme="dark"] .acc-nav-main-btn.active { color: var(--accent); }
        .acc-logout-side {
            margin-top: 8px; padding-top: 12px; border-top: 1px solid var(--line); background: none;
            border-left: 0; border-right: 0; border-bottom: 0; text-align: left; font: inherit;
            font-size: 13.5px; font-weight: 600; color: #E11D48; cursor: pointer; padding-left: 4px;
        }
        [data-theme="dark"] .acc-logout-side { color: #FF7D8C; }
        .acc-main {
            background: var(--surface); border-radius: 16px; padding: 26px 32px 34px;
            box-shadow: 0 0 0 1px var(--line), 0 24px 48px -18px rgba(10, 15, 29, .5); position: relative;
        }
        .acc-close-btn {
            position: absolute; top: 18px; right: 20px; width: 34px; height: 34px; border-radius: 50%;
            border: 1px solid var(--line); background: var(--band); color: var(--ink); font-size: 14px;
            cursor: pointer; display: flex; align-items: center; justify-content: center;
        }
        .acc-notice {
            display: flex; align-items: center; justify-content: space-between; gap: 12px;
            padding: 11px 16px; border-radius: 6px; border: 1px solid rgba(227, 174, 63, .55);
            background: rgba(227, 174, 63, .1); font-size: 13px; margin-bottom: 20px; margin-right: 40px;
        }
        .acc-notice-close { background: none; border: 0; color: var(--ink-soft); cursor: pointer; font-size: 14px; }
        .acc-head { padding-bottom: 18px; border-bottom: 1px solid var(--line); margin-bottom: 26px; }
        .acc-head h3 { font-family: var(--display); font-size: 20px; font-weight: 600; margin-bottom: 4px; }
        .acc-head p { font-size: 13.5px; color: var(--ink-soft); }
        .acc-profile-body { display: grid; grid-template-columns: 1fr 240px; gap: 28px; align-items: start; }
        .acc-form-grid { display: grid; grid-template-columns: 140px 1fr; gap: 18px 20px; align-items: center; font-size: 14px; }
        .acc-label { text-align: right; color: var(--ink-soft); }
        .acc-val-row { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; min-height: 38px; }
        .acc-input {
            width: 100%; max-width: 340px; height: 40px; padding: 0 12px; border-radius: 4px;
            border: 1px solid var(--line); background: var(--ground); color: var(--ink); font: inherit; font-size: 14px;
        }
        .acc-input:focus { outline: none; border-color: var(--ink); }
        .acc-link-btn {
            background: none; border: 0; padding: 0; color: #3B82F6; text-decoration: underline;
            text-underline-offset: 3px; font: inherit; font-size: 13.5px; cursor: pointer;
        }
        [data-theme="dark"] .acc-link-btn { color: #60A5FA; }
        .acc-radios { display: flex; align-items: center; gap: 18px; }
        .acc-radio { display: inline-flex; align-items: center; gap: 7px; cursor: pointer; font-size: 14px; }
        .acc-radio input { accent-color: #EE4D2D; width: 16px; height: 16px; cursor: pointer; }
        .acc-save-btn {
            height: 40px; padding: 0 24px; border: 0; border-radius: 4px; background: #EE4D2D;
            color: #FFFFFF; font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; transition: opacity .15s;
        }
        .acc-save-btn:hover { opacity: .9; }
        .acc-avatar-col {
            border-left: 1px solid var(--line); padding-left: 24px; display: flex; flex-direction: column;
            align-items: center; gap: 14px; text-align: center;
        }
        .acc-big-avatar {
            width: 100px; height: 100px; border-radius: 50%; background: var(--ink); color: var(--ground);
            font-family: var(--display); font-size: 38px; font-weight: 700;
            display: flex; align-items: center; justify-content: center; overflow: hidden;
        }
        .acc-choose-img-btn {
            height: 38px; padding: 0 18px; border-radius: 4px; border: 1px solid var(--line);
            background: var(--ground); color: var(--ink); font: inherit; font-size: 13.5px; cursor: pointer;
        }
        .acc-choose-img-btn:hover { border-color: var(--ink); }
        .acc-img-hint { font-size: 12px; line-height: 1.5; color: var(--ink-soft); }
        .acc-order-card { border: 1px solid var(--line); border-radius: 8px; padding: 14px 16px; margin-bottom: 12px; background: var(--ground); }

        @media (max-width: 820px) {
            .auth-modal { grid-template-columns: 1fr; border-radius: 28px; }
            .auth-visual { display: none; }
            .auth-panel { padding: 28px 22px; }
            .acc-shell, .acc-profile-body { grid-template-columns: 1fr; }
            .acc-avatar-col { border-left: 0; border-top: 1px solid var(--line); padding-left: 0; padding-top: 20px; order: -1; }
            .acc-form-grid { grid-template-columns: 1fr; gap: 8px; }
            .acc-label { text-align: left; margin-top: 8px; }
        }
    `;
    document.head.appendChild(styleEl);

    // Chèn nút Tài khoản vào <nav>
    const navEl = document.querySelector('header nav');
    const themeSwitchEl = document.querySelector('.ux-theme-switch');
    if (navEl && !document.getElementById('user-account-btn')) {
        const userBtn = document.createElement('button');
        userBtn.className = 'user-btn';
        userBtn.id = 'user-account-btn';
        userBtn.type = 'button';
        userBtn.title = 'Tài khoản thành viên';
        userBtn.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                <circle cx="12" cy="7" r="4" />
            </svg>
            <span id="user-btn-label">Đăng nhập</span>
        `;
        if (themeSwitchEl) navEl.insertBefore(userBtn, themeSwitchEl);
        else navEl.appendChild(userBtn);
    }

    // Chèn HTML Auth Modal & Profile Modal (Gốc từ Web_Test.html)
    const modalsContainer = document.createElement('div');
    modalsContainer.innerHTML = `
    <div id="profile-overlay" role="dialog" aria-modal="true" aria-labelledby="acc-panel-title">
        <div class="acc-shell">
            <aside class="acc-sidebar">
                <div class="acc-side-user">
                    <div class="acc-side-avatar" id="acc-side-avatar">T</div>
                    <div style="min-width:0;">
                        <div class="acc-side-name" id="acc-side-name">Thành viên</div>
                        <button type="button" class="acc-side-edit" data-acc-tab="profile">✎ Sửa Hồ Sơ</button>
                    </div>
                </div>
                <div class="acc-nav">
                    <div class="acc-nav-group-title">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" stroke-width="2">
                            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                            <circle cx="12" cy="7" r="4" />
                        </svg>
                        <span>Tài Khoản Của Tôi</span>
                    </div>
                    <div class="acc-nav-sub">
                        <button type="button" class="acc-nav-item active" data-acc-tab="profile">Hồ Sơ</button>
                        <button type="button" class="acc-nav-item" data-acc-tab="address">Địa Chỉ</button>
                        <button type="button" class="acc-nav-item" data-acc-tab="password">Đổi Mật Khẩu</button>
                    </div>
                    <button type="button" class="acc-nav-main-btn" data-acc-tab="orders">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" stroke-width="2">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                            <polyline points="14 2 14 8 20 8" />
                            <line x1="16" y1="13" x2="8" y2="13" />
                            <line x1="16" y1="17" x2="8" y2="17" />
                        </svg>
                        <span>Đơn Mua</span>
                    </button>
                    <button type="button" class="acc-logout-side" id="profile-logout-btn">Đăng xuất tài khoản</button>
                </div>
            </aside>

            <section class="acc-main">
                <button class="acc-close-btn" id="profile-close" type="button" aria-label="Đóng">✕</button>
                <div class="acc-notice" id="acc-notice-banner">
                    <span>ⓘ Thông tin cá nhân của bạn được bảo mật theo chính sách thành viên Tơ Studio.</span>
                    <button type="button" class="acc-notice-close" id="acc-notice-close" aria-label="Ẩn thông báo">✕</button>
                </div>
                <div class="acc-head">
                    <h3 id="acc-panel-title">Hồ Sơ Của Tôi</h3>
                    <p id="acc-panel-sub">Quản lý thông tin hồ sơ để bảo mật tài khoản</p>
                </div>
                <div id="acc-panel-content"></div>
            </section>
        </div>
    </div>

    <div id="auth-overlay" role="dialog" aria-modal="true" aria-labelledby="auth-title">
        <div class="auth-modal">
            <div class="auth-visual">
                <div class="auth-visual-top">
                    <span class="logo">Tơ<span>Studio</span></span>
                    <p style="font-size:13px; color:#B9C4DE; margin-top:6px;">Thành viên Tơ Studio · Thu Đông 2026</p>
                </div>
                <div class="auth-visual-arch">
                    <img src="images/vay-sen.jpg" alt="Bộ sưu tập Sương Sớm">
                </div>
                <div class="auth-perks">
                    <strong>Đặc quyền thành viên</strong>
                    <span>· Lưu sẵn thông tin giao hàng &amp; lịch sử size</span>
                    <span>· Ưu tiên đặt trước các đợt may giới hạn</span>
                    <span>· Miễn phí vận chuyển cho đơn từ 1.500.000đ</span>
                </div>
            </div>

            <div class="auth-panel">
                <button class="auth-close" id="auth-close" type="button" aria-label="Đóng">✕</button>
                <div class="auth-tabs" role="tablist">
                    <button class="auth-tab" id="tab-login" type="button" role="tab" aria-selected="false">Đăng nhập</button>
                    <button class="auth-tab active" id="tab-register" type="button" role="tab" aria-selected="true">Đăng ký</button>
                </div>

                <div class="auth-header-block">
                    <h3 class="auth-title" id="auth-title">Đăng ký</h3>
                    <p class="auth-subtitle" id="auth-heading">Chỉ mất khoảng một phút để trở thành thành viên Tơ Studio</p>
                </div>

                <!-- Form Đăng nhập -->
                <form class="auth-form" id="login-form" style="display:none" novalidate>
                    <div class="u244-sm" role="alert"><div><div class="u244-sb"><b><i>!</i><span class="u244-ct"></span></b><ul></ul></div></div></div>
                    <div class="auth-field" data-field="login-email">
                        <label for="login-email">Email hoặc Số điện thoại</label>
                        <div class="u244-bx">
                            <input type="text" id="login-email" placeholder="ban@email.com hoặc 0908..." autocomplete="off" aria-describedby="login-email-ms">
                            <span class="u244-ok" aria-hidden="true"></span>
                        </div>
                        <div class="u244-ms"><div><span id="login-email-ms">Vui lòng nhập email hoặc số điện thoại hợp lệ</span></div></div>
                    </div>
                    <div class="auth-field" data-field="login-pass">
                        <label for="login-pass">Mật khẩu</label>
                        <div class="u244-bx">
                            <input type="password" id="login-pass" placeholder="••••••••" autocomplete="current-password" aria-describedby="login-pass-ms">
                            <span class="u244-ok" aria-hidden="true"></span>
                        </div>
                        <div class="u244-ms"><div><span id="login-pass-ms">Vui lòng nhập mật khẩu của bạn</span></div></div>
                    </div>
                    <div class="auth-row-meta">
                        <button type="button" class="u244-ag" id="login-remember-btn" role="checkbox" aria-checked="true">
                            <i aria-hidden="true"></i>Ghi nhớ đăng nhập
                        </button>
                        <a href="#quen-mat-khau" id="forgot-pass-link" style="font-weight:700; text-underline-offset:3px;">Quên mật khẩu?</a>
                    </div>
                    <button class="auth-submit" id="login-submit-btn" type="submit">Đăng nhập</button>
                </form>

                <!-- Màn hình khóa tạm thời 30s khi nhập sai 5 lần (Lucian #067 từ Web_Test.html) -->
                <div class="u067-lockout" id="login-lockout-screen" role="region" aria-label="Tạm khóa đăng nhập">
                    <div class="u067-dial" id="u067-dial" role="timer" aria-live="off">
                        <svg viewBox="0 0 168 168" aria-hidden="true">
                            <circle class="t" cx="84" cy="84" r="78" />
                            <circle class="p" cx="84" cy="84" r="78" pathLength="100" />
                        </svg>
                        <span class="u067-ticks" aria-hidden="true"></span>
                        <span class="u067-lock" aria-hidden="true">
                            <svg viewBox="0 0 62 70">
                                <path class="u067-sh" d="M16 32V22a15 15 0 0 1 30 0v10" />
                                <rect class="u067-bd" x="6" y="30" width="50" height="38" rx="10" />
                                <circle class="u067-kh" cx="31" cy="47" r="5" />
                                <rect class="u067-kh" x="29" y="49" width="4" height="9" rx="2" />
                            </svg>
                        </span>
                        <span class="u067-time" id="u067-time" aria-hidden="true"></span>
                    </div>
                    <div class="u067-t" aria-live="polite">
                        <h3 class="a">Tạm khóa đăng nhập</h3>
                        <h3 class="b">Bạn có thể thử lại</h3>
                    </div>
                    <p class="u067-p" id="u067-desc">Tài khoản tạm khóa 30 giây do nhập sai mật khẩu 5 lần liên tiếp.</p>
                    <div class="u067-acts">
                        <button class="u067-b u067-in" id="u067-signin-again" type="button" aria-disabled="true">Đăng nhập lại</button>
                        <button class="u067-b u067-mail" id="u067-reset-link" type="button">Quên mật khẩu? Gửi mã OTP đặt lại</button>
                    </div>
                </div>

                <!-- Form Đăng ký -->
                <form class="auth-form" id="register-form" novalidate>
                    <div class="u244-sm" role="alert"><div><div class="u244-sb"><b><i>!</i><span class="u244-ct"></span></b><ul></ul></div></div></div>
                    <div class="auth-field" data-field="reg-name">
                        <label for="reg-name">Họ và tên</label>
                        <div class="u244-bx">
                            <input type="text" id="reg-name" placeholder="Nhập họ và tên của bạn" autocomplete="name" aria-describedby="reg-name-ms">
                            <span class="u244-ok" aria-hidden="true"></span>
                        </div>
                        <div class="u244-ms"><div><span id="reg-name-ms">Vui lòng nhập họ và tên của bạn</span></div></div>
                    </div>
                    <div class="auth-field" data-field="reg-email">
                        <label for="reg-email">Email</label>
                        <div class="u244-bx">
                            <input type="email" id="reg-email" placeholder="ten@domain.com" autocomplete="email" aria-describedby="reg-email-ms">
                            <span class="u244-ok" aria-hidden="true"></span>
                        </div>
                        <div class="u244-ms"><div><span id="reg-email-ms">Email chưa đúng định dạng (VD: ten@domain.com)</span></div></div>
                    </div>
                    <div class="auth-field" data-field="reg-pass">
                        <label for="reg-pass">Mật khẩu</label>
                        <div class="u244-bx">
                            <input type="password" id="reg-pass" placeholder="Tối thiểu 8 ký tự, gồm ít nhất 1 chữ số" autocomplete="new-password" aria-describedby="reg-pass-ms">
                            <span class="u244-ok" aria-hidden="true"></span>
                        </div>
                        <div class="u244-ms"><div><span id="reg-pass-ms">Dùng 8+ ký tự với ít nhất một chữ số</span></div></div>
                    </div>
                    <div class="auth-field" data-field="reg-phone">
                        <label for="reg-phone">Số điện thoại (tùy chọn)</label>
                        <div class="u244-bx">
                            <input type="tel" id="reg-phone" placeholder="0908 123 456" autocomplete="tel" aria-describedby="reg-phone-ms">
                            <span class="u244-ok" aria-hidden="true"></span>
                        </div>
                        <div class="u244-ms"><div><span id="reg-phone-ms">Số điện thoại không hợp lệ (9–11 chữ số)</span></div></div>
                    </div>
                    <button type="button" class="u244-ag" id="reg-agree" role="checkbox" aria-checked="false">
                        <i aria-hidden="true"></i>Tôi đồng ý với điều khoản và chính sách bảo mật
                    </button>
                    <button class="auth-submit" id="reg-submit-btn" type="submit">Đăng ký</button>
                </form>

                <!-- Step 1: Nhập Email hoặc SĐT khôi phục -->
                <form class="auth-form" id="forgot-form" style="display:none" novalidate>
                    <div class="u244-sm" role="alert"><div><div class="u244-sb"><b><i>!</i><span class="u244-ct"></span></b><ul></ul></div></div></div>
                    <div class="auth-field" data-field="forgot-identity">
                        <label for="forgot-identity">Email hoặc Số điện thoại đã đăng ký</label>
                        <div class="u244-bx">
                            <input type="text" id="forgot-identity" placeholder="ten@domain.com hoặc 0908 123 456" autocomplete="off" aria-describedby="forgot-identity-ms">
                            <span class="u244-ok" aria-hidden="true"></span>
                        </div>
                        <div class="u244-ms"><div><span id="forgot-identity-ms">Vui lòng nhập email hoặc số điện thoại hợp lệ</span></div></div>
                    </div>
                    <button class="auth-submit" id="forgot-submit-btn" type="submit">Tiếp tục →</button>
                    <button type="button" class="auth-back-link" id="back-to-login-btn">← Quay lại Đăng nhập</button>
                </form>

                <!-- Step 2: Nhập mã OTP 6 số (#026) -->
                <div class="auth-form" id="reset-otp-step" style="display:none">
                    <div class="u026-wrap" id="u026-box">
                        <span class="u026-ic" aria-hidden="true">
                            <svg viewBox="0 0 24 24"><rect x="6" y="2.5" width="12" height="19" rx="3" /><path d="M10.5 18.5h3" /></svg>
                        </span>
                        <p class="u026-t">Nhập mã xác nhận</p>
                        <p class="u026-s">Mã 6 chữ số đã được gửi tới <b id="otp-target-mask">•••• 2981</b></p>
                        <div class="u026-row">
                            <span class="u026-c" style="--i:0"></span>
                            <span class="u026-c" style="--i:1"></span>
                            <span class="u026-c" style="--i:2"></span>
                            <i class="sep" aria-hidden="true"></i>
                            <span class="u026-c" style="--i:3"></span>
                            <span class="u026-c" style="--i:4"></span>
                            <span class="u026-c" style="--i:5"></span>
                            <input class="u026-real" id="otp-real-input" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" aria-label="Mã xác nhận 6 chữ số">
                        </div>
                        <p class="u026-msg" id="otp-timer-msg">Gửi lại mã sau 2:59</p>
                        <div class="u026-demo-hint" id="otp-delivery-status" style="display:none;">Mã OTP thử nghiệm: <b id="otp-demo-code">482915</b></div>
                        <details id="otp-gateway-details" style="margin-top:8px; width:100%; max-width:340px; text-align:left; font-size:11.5px; color:var(--u244-ink-2); background:var(--u244-surface-2); border-radius:12px; padding:8px 12px; box-shadow:inset 0 0 0 1px var(--u244-line);">
                            <summary style="cursor:pointer; font-weight:700; color:var(--u244-ink);">⚙ Cấu hình gửi OTP thật (EmailJS / SMS API)</summary>
                            <div style="display:flex; flex-direction:column; gap:6px; margin-top:8px;">
                                <input type="text" id="ejs-public-key" placeholder="EmailJS Public Key" style="height:32px; padding:0 8px; border-radius:8px; border:1px solid var(--u244-line); background:var(--u244-surface); color:var(--u244-ink); font-size:11.5px;">
                                <input type="text" id="ejs-service-id" placeholder="EmailJS Service ID (VD: service_xxx)" style="height:32px; padding:0 8px; border-radius:8px; border:1px solid var(--u244-line); background:var(--u244-surface); color:var(--u244-ink); font-size:11.5px;">
                                <input type="text" id="ejs-template-id" placeholder="EmailJS Template ID (VD: template_xxx)" style="height:32px; padding:0 8px; border-radius:8px; border:1px solid var(--u244-line); background:var(--u244-surface); color:var(--u244-ink); font-size:11.5px;">
                                <input type="url" id="sms-webhook-url" placeholder="SMS/Zalo ZNS Backend API URL (tùy chọn)" style="height:32px; padding:0 8px; border-radius:8px; border:1px solid var(--u244-line); background:var(--u244-surface); color:var(--u244-ink); font-size:11.5px;">
                                <button type="button" id="save-otp-gateway-btn" style="height:30px; border:0; border-radius:8px; background:var(--u244-accent); color:#fff; font-weight:700; font-size:11.5px; cursor:pointer;">Lưu cấu hình gửi thật</button>
                            </div>
                        </details>
                    </div>
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-top:4px;">
                        <button type="button" class="auth-back-link" id="otp-back-btn">← Đổi Email / SĐT</button>
                        <button type="button" class="u026-resend-btn" id="otp-resend-btn">Gửi lại mã mới</button>
                    </div>
                </div>

                <!-- Step 3: Đặt mật khẩu mới -->
                <form class="auth-form" id="reset-newpass-form" style="display:none" novalidate>
                    <div class="u244-sm" role="alert"><div><div class="u244-sb"><b><i>!</i><span class="u244-ct"></span></b><ul></ul></div></div></div>
                    <div class="auth-field" data-field="reset-pass1">
                        <label for="reset-pass1">Mật khẩu mới</label>
                        <div class="u244-bx">
                            <input type="password" id="reset-pass1" placeholder="Tối thiểu 8 ký tự, gồm ít nhất 1 chữ số" autocomplete="new-password" aria-describedby="reset-pass1-ms">
                            <span class="u244-ok" aria-hidden="true"></span>
                        </div>
                        <div class="u244-ms"><div><span id="reset-pass1-ms">Dùng 8+ ký tự với ít nhất một chữ số</span></div></div>
                    </div>
                    <div class="auth-field" data-field="reset-pass2">
                        <label for="reset-pass2">Xác nhận mật khẩu mới</label>
                        <div class="u244-bx">
                            <input type="password" id="reset-pass2" placeholder="Nhập lại mật khẩu mới" autocomplete="new-password" aria-describedby="reset-pass2-ms">
                            <span class="u244-ok" aria-hidden="true"></span>
                        </div>
                        <div class="u244-ms"><div><span id="reset-pass2-ms">Mật khẩu xác nhận chưa trùng khớp</span></div></div>
                    </div>
                    <button class="auth-submit" id="reset-save-btn" type="submit">Cập nhật mật khẩu</button>
                </form>

                <!-- Social Sign-in Block (#402) -->
                <div id="social-auth-section" style="display:flex; flex-direction:column; gap:12px;">
                    <div class="auth-divider">hoặc tiếp tục với</div>
                    <div class="u402" id="u402-social-root">
                        <div class="u402-st">
                            <button type="button" class="u402-b u402-kakao" style="--i:0" data-n="Kakao"><span class="u402-ic" aria-hidden="true"><svg viewBox="2 2.6 20 20"><path fill="#000000" d="M12 18.75c-.591 0-1.1697-.0413-1.7317-.1209-.5626.3965-3.813 2.6797-4.1198 2.7225 0 0-.1258.0489-.2328-.0141s-.0876-.2282-.0876-.2282c.0322-.2198.8426-3.0183.992-3.5333-2.7452-1.36-4.5701-3.7686-4.5701-6.5135C2.25 6.8168 6.6152 3.375 12 3.375s9.75 3.4418 9.75 7.6875c0 4.2457-4.3652 7.6875-9.75 7.6875z"/></svg></span><span class="u402-lb"><span class="u402-tx">Đăng nhập với Kakao</span></span></button>
                            <button type="button" class="u402-b u402-naver" style="--i:1" data-n="Naver"><span class="u402-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="#FFFFFF" d="M16.273 12.845 7.376 0H0v24h7.726V11.156L16.624 24H24V0h-7.727v12.845Z"/></svg></span><span class="u402-lb"><span class="u402-tx">Đăng nhập với NAVER</span></span></button>
                            <button type="button" class="u402-b u402-apple" style="--i:2" data-n="Apple"><span class="u402-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg></span><span class="u402-lb"><span class="u402-tx">Đăng nhập với Apple</span></span></button>
                            <button type="button" class="u402-b u402-google" style="--i:3" data-n="Google"><span class="u402-ic" aria-hidden="true"><svg viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg></span><span class="u402-lb"><span class="u402-tx">Đăng nhập với Google</span></span></button>
                        </div>
                        <p class="u402-live" role="status"></p>
                    </div>
                    <div style="text-align:center;">
                        <button type="button" id="config-google-oauth-btn" style="background:none; border:0; padding:0; font:inherit; font-size:11.5px; font-weight:600; color:var(--u244-ink-3); text-decoration:underline; text-underline-offset:3px; cursor:pointer;">⚙ Cấu hình Google Client ID (OAuth thật)</button>
                    </div>
                </div>

                <div class="auth-divider">hoặc</div>
                <button class="auth-guest-btn" id="auth-guest-btn" type="button">Tiếp tục xem với tư cách Khách →</button>
            </div>
        </div>
    </div>
    `;
    document.body.appendChild(modalsContainer);

    // ── Toast helper ──
    let toastTimer = null;
    window.showToast = function (msg) {
        let toastEl = document.getElementById('toast') || document.querySelector('.toast');
        if (!toastEl) {
            toastEl = document.createElement('div');
            toastEl.id = 'toast';
            document.body.appendChild(toastEl);
        }
        toastEl.textContent = msg;
        toastEl.classList.add('show', 'visible');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show', 'visible'), 2500);
    };

    // ── Biến DOM & State đồng bộ 100% từ Web_Test.html ──
    const authOverlayEl = document.getElementById('auth-overlay');
    const tabLoginBtn = document.getElementById('tab-login');
    const tabRegisterBtn = document.getElementById('tab-register');
    const loginFormEl = document.getElementById('login-form');
    const registerFormEl = document.getElementById('register-form');
    const forgotFormEl = document.getElementById('forgot-form');
    const resetOtpStepEl = document.getElementById('reset-otp-step');
    const resetNewpassFormEl = document.getElementById('reset-newpass-form');
    const authTitleEl = document.getElementById('auth-title');
    const authHeadingEl = document.getElementById('auth-heading');
    const userBtnLabelEl = document.getElementById('user-btn-label');
    const loginRememberBtn = document.getElementById('login-remember-btn');
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function getCurrentUser() {
        return JSON.parse(localStorage.getItem('to_studio_current_user') || 'null');
    }

    function isVerifiedMember() {
        const current = getCurrentUser();
        if (!current) return false;
        const users = JSON.parse(localStorage.getItem('to_studio_users') || '[]');
        const matched = users.find(u =>
            (current.email && u.email && u.email.toLowerCase() === current.email.toLowerCase()) ||
            (current.phone && u.phone && u.phone === current.phone)
        );
        return Boolean(matched && (matched.status || 'Hoạt động') === 'Hoạt động');
    }

    window.requireRegisteredMember = function () {
        if (isVerifiedMember()) return true;
        if (getCurrentUser()) setCurrentUser(null);
        window.showToast('Bạn cần đăng nhập / đăng ký thành viên để mua sản phẩm!');
        openAuthModal('register');
        return false;
    };

    function getUserCartKey() {
        const user = getCurrentUser();
        if (!user) return '';
        const uid = user.id || user.email || user.phone || '';
        return uid ? 'to_studio_cart_' + uid.toLowerCase() : '';
    }

    function syncPageCartWithUser() {
        const key = getUserCartKey();
        const userCart = key ? JSON.parse(localStorage.getItem(key) || '{}') : {};
        if (typeof window.cart === 'object' && window.cart !== null) {
            Object.keys(window.cart).forEach(k => delete window.cart[k]);
            Object.assign(window.cart, userCart);
        }
        const legacyCart = JSON.parse(localStorage.getItem('to_studio_cart') || '{}');
        if (key && Object.keys(legacyCart).length > 0) {
            Object.entries(legacyCart).forEach(([itemKey, qty]) => {
                window.cart[itemKey] = (window.cart[itemKey] || 0) + qty;
            });
            localStorage.setItem(key, JSON.stringify(window.cart));
            localStorage.removeItem('to_studio_cart');
        }
        if (typeof window.renderCount === 'function') window.renderCount();
        if (typeof window.renderDrawer === 'function') window.renderDrawer();
        if (typeof window.renderProducts === 'function') window.renderProducts();
    }

    window.saveCart = function () {
        const key = getUserCartKey();
        if (key && typeof window.cart === 'object') {
            localStorage.setItem(key, JSON.stringify(window.cart));
            localStorage.removeItem('to_studio_cart');
            notifySync('cart_updated');
        }
    };

    function syncUserUI() {
        const user = getCurrentUser();
        const btn = document.getElementById('user-account-btn');
        if (user) {
            const shortName = user.name.trim().split(' ').pop();
            userBtnLabelEl.textContent = shortName;
            btn.title = `Đang đăng nhập: ${user.name} (Nhấp để mở Hồ sơ)`;
            const nameInput = document.getElementById('cust-name');
            const phoneInput = document.getElementById('cust-phone');
            const emailInput = document.getElementById('cust-email');
            const addrInput = document.getElementById('cust-address');
            if (nameInput && !nameInput.value) nameInput.value = user.name || '';
            if (phoneInput && !phoneInput.value) phoneInput.value = user.phone || '';
            if (emailInput && !emailInput.value) emailInput.value = user.email || '';
            if (addrInput && !addrInput.value) addrInput.value = user.address || '';
        } else {
            userBtnLabelEl.textContent = 'Đăng nhập';
            btn.title = 'Đăng nhập / Đăng ký thành viên';
        }
        syncPageCartWithUser();
    }

    function setCurrentUser(user) {
        if (user) localStorage.setItem('to_studio_current_user', JSON.stringify(user));
        else localStorage.removeItem('to_studio_current_user');
        syncUserUI();
        notifySync('auth_changed');
    }

    document.addEventListener('click', e => {
        if (e.target.closest('.add-btn[data-id]') || e.target.closest('#modal-add-btn') || e.target.closest('#checkout-btn')) {
            if (!isVerifiedMember()) {
                e.preventDefault();
                e.stopImmediatePropagation();
                window.requireRegisteredMember();
            }
        }
    }, true);

    loginRememberBtn.addEventListener('click', () => {
        const next = loginRememberBtn.getAttribute('aria-checked') !== 'true';
        loginRememberBtn.setAttribute('aria-checked', String(next));
    });

    // ── Form Validator (#244 y hệt Web_Test.html) ──
    function createInteractiveFormValidator(formEl, fieldConfigs, agreeBtn = null) {
        const ul = formEl.querySelector('.u244-sb ul');
        const ct = formEl.querySelector('.u244-ct');
        let tried = false;

        const fields = fieldConfigs.map(cfg => {
            const wrap = formEl.querySelector(`[data-field="${cfg.id}"]`);
            const inp = document.getElementById(cfg.id);
            inp.addEventListener('input', () => {
                if (tried) updateState();
                else {
                    const valid = cfg.rule(inp.value);
                    wrap.classList.toggle('is-good', valid && inp.value.trim().length > 0);
                    if (valid) wrap.classList.remove('is-bad');
                }
            });
            return { wrap, inp, label: cfg.label, rule: cfg.rule };
        });

        if (agreeBtn) {
            agreeBtn.addEventListener('click', () => {
                const next = agreeBtn.getAttribute('aria-checked') !== 'true';
                agreeBtn.setAttribute('aria-checked', String(next));
                if (tried) updateState();
            });
        }

        function getBadIndices() {
            const bad = [];
            fields.forEach((f, i) => { if (!f.rule(f.inp.value)) bad.push(i); });
            if (agreeBtn && agreeBtn.getAttribute('aria-checked') !== 'true') bad.push(fields.length);
            return bad;
        }

        function scrollToTarget(el, cb) {
            const y = Math.max(0, el.offsetTop - 60);
            const y0 = authOverlayEl.scrollTop;
            const t0 = performance.now();
            const ms = prefersReducedMotion ? 0 : 450;
            (function step(now) {
                const k = ms ? Math.min(1, (now - t0) / ms) : 1;
                const e = 1 - Math.pow(1 - k, 3);
                authOverlayEl.scrollTop = y0 + (y - y0) * e;
                if (k < 1) requestAnimationFrame(step);
                else if (cb) cb();
            })(t0);
        }

        function shake(el) {
            el.classList.remove('is-shake');
            void el.offsetWidth;
            el.classList.add('is-shake');
        }

        function updateState() {
            const bad = getBadIndices();
            fields.forEach((f, i) => {
                const wrong = bad.indexOf(i) >= 0;
                f.wrap.classList.toggle('is-bad', wrong);
                f.wrap.classList.toggle('is-good', !wrong && f.inp.value.trim().length > 0);
                f.inp.setAttribute('aria-invalid', String(wrong));
            });
            if (agreeBtn) agreeBtn.classList.toggle('is-bad', bad.indexOf(fields.length) >= 0);
            Array.prototype.forEach.call(ul.children, li => {
                li.classList.toggle('is-fixed', bad.indexOf(+li.dataset.i) < 0);
            });
            ct.textContent = `${bad.length} trường cần kiểm tra`;
            formEl.classList.toggle('is-err', bad.length > 0);
            return bad;
        }

        function validateOnSubmit() {
            tried = true;
            const bad = updateState();
            if (!bad.length) return true;
            ul.innerHTML = '';
            bad.forEach(i => {
                const li = document.createElement('li');
                li.dataset.i = i;
                const a = document.createElement('a');
                a.href = '#';
                a.textContent = i < fields.length ? fields[i].label : 'Điều khoản & bảo mật';
                a.addEventListener('click', ev => {
                    ev.preventDefault();
                    const target = i < fields.length ? fields[i] : null;
                    scrollToTarget(target ? target.wrap : agreeBtn, () => {
                        (target ? target.inp : agreeBtn).focus({ preventScroll: true });
                    });
                });
                li.appendChild(a);
                ul.appendChild(li);
            });
            bad.forEach(i => shake(i < fields.length ? fields[i].wrap : agreeBtn));
            const first = bad[0];
            setTimeout(() => {
                const target = first < fields.length ? fields[first] : null;
                scrollToTarget(target ? target.wrap : agreeBtn, () => {
                    (target ? target.inp : agreeBtn).focus({ preventScroll: true });
                });
            }, prefersReducedMotion ? 0 : 180);
            return false;
        }

        function resetValidation() {
            tried = false;
            formEl.classList.remove('is-err');
            ul.innerHTML = '';
            fields.forEach(f => {
                f.wrap.classList.remove('is-bad', 'is-good', 'is-shake');
                f.inp.removeAttribute('aria-invalid');
            });
            if (agreeBtn) agreeBtn.classList.remove('is-bad', 'is-shake');
        }

        return { validateOnSubmit, resetValidation, updateState };
    }

    const loginValidator = createInteractiveFormValidator(loginFormEl, [
        {
            id: 'login-email',
            label: 'Email hoặc SĐT',
            rule: v => {
                const val = v.trim();
                return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val) || /^[0-9+\s.-]{8,15}$/.test(val);
            }
        },
        { id: 'login-pass', label: 'Mật khẩu', rule: v => v.length >= 6 }
    ]);

    const regAgreeBtn = document.getElementById('reg-agree');
    const registerValidator = createInteractiveFormValidator(registerFormEl, [
        { id: 'reg-name', label: 'Họ và tên', rule: v => v.trim().length > 0 },
        { id: 'reg-email', label: 'Email', rule: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) },
        { id: 'reg-pass', label: 'Mật khẩu', rule: v => v.length >= 8 && /\d/.test(v) },
        {
            id: 'reg-phone',
            label: 'Số điện thoại',
            rule: v => {
                const cleaned = v.replace(/[\s.-]/g, '');
                return cleaned.length === 0 || /^[0-9]{9,11}$/.test(cleaned);
            }
        }
    ], regAgreeBtn);

    let pendingResetAccount = null;

    const forgotValidator = createInteractiveFormValidator(forgotFormEl, [
        {
            id: 'forgot-identity',
            label: 'Email hoặc SĐT',
            rule: v => {
                const val = v.trim();
                return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val) || /^[0-9+\s.-]{8,15}$/.test(val);
            }
        }
    ]);

    const newpassValidator = createInteractiveFormValidator(resetNewpassFormEl, [
        { id: 'reset-pass1', label: 'Mật khẩu mới', rule: v => v.length >= 8 && /\d/.test(v) },
        { id: 'reset-pass2', label: 'Xác nhận mật khẩu', rule: v => v.length >= 8 && v === document.getElementById('reset-pass1').value }
    ]);

    function maskContactTarget(raw) {
        const val = raw.trim();
        if (val.includes('@')) {
            const [local, domain] = val.split('@');
            const visible = local.slice(0, Math.min(2, local.length));
            return `${visible}••••@${domain}`;
        }
        const digits = val.replace(/\D/g, '');
        return `•••• ${digits.slice(-4)}`;
    }

    // ── Controller OTP (#026 y hệt Web_Test.html) ──
    const otpController = (() => {
        const box = document.getElementById('u026-box');
        const input = document.getElementById('otp-real-input');
        const cells = Array.from(box.querySelectorAll('.u026-c'));
        const msg = document.getElementById('otp-timer-msg');
        const demoCodeEl = document.getElementById('otp-demo-code');
        let code = '', prev = '', left = 179, tick = null;

        function generateRandomOtp() {
            if (window.crypto && window.crypto.getRandomValues) {
                const arr = new Uint32Array(1);
                window.crypto.getRandomValues(arr);
                return String(arr[0] % 1000000).padStart(6, '0');
            }
            return String(Math.floor(Math.random() * 1000000)).padStart(6, '0');
        }

        function paint() {
            const v = input.value;
            cells.forEach((c, i) => {
                const ch = v[i] || '';
                if (ch !== (prev[i] || '')) c.innerHTML = ch ? `<span>${ch}</span>` : '';
                c.classList.toggle('has', !!ch);
                c.classList.toggle('cur', document.activeElement === input && i === Math.min(v.length, 5));
            });
            prev = v;
        }

        function startTimer() {
            clearInterval(tick);
            left = 179;
            msg.textContent = 'Gửi lại mã sau 2:59';
            tick = setInterval(() => {
                if (resetOtpStepEl.style.display === 'none') { clearInterval(tick); return; }
                if (box.classList.contains('is-bad') || box.classList.contains('is-check') || box.classList.contains('is-ok')) return;
                left = Math.max(0, left - 1);
                msg.textContent = left
                    ? `Gửi lại mã sau ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
                    : 'Bạn có thể yêu cầu gửi lại mã mới ngay bây giờ';
            }, 1000);
        }

        function reset() {
            code = generateRandomOtp();
            demoCodeEl.textContent = code;
            box.classList.remove('is-check', 'is-ok', 'is-bad');
            input.value = '';
            prev = '';
            paint();
            startTimer();
            return code;
        }

        function verify() {
            box.classList.add('is-check');
            msg.textContent = 'Đang kiểm tra mã xác nhận...';
            setTimeout(() => {
                box.classList.remove('is-check');
                if (input.value === code) {
                    box.classList.add('is-ok');
                    msg.textContent = '✓ Xác thực thành công';
                    input.blur();
                    clearInterval(tick);
                    setTimeout(() => {
                        switchAuthTab('reset-newpass');
                        setTimeout(() => document.getElementById('reset-pass1').focus(), 60);
                    }, prefersReducedMotion ? 0 : 750);
                } else {
                    box.classList.add('is-bad');
                    msg.textContent = 'Mã xác nhận chưa đúng. Vui lòng thử lại';
                    setTimeout(() => {
                        box.classList.remove('is-bad');
                        input.value = '';
                        prev = '';
                        paint();
                        input.focus();
                    }, prefersReducedMotion ? 500 : 850);
                }
            }, prefersReducedMotion ? 60 : 580);
        }

        input.addEventListener('input', () => {
            input.value = input.value.replace(/\D/g, '').slice(0, 6);
            if (box.classList.contains('is-ok')) box.classList.remove('is-ok');
            paint();
            if (input.value.length === 6) verify();
        });
        input.addEventListener('focus', paint);
        input.addEventListener('blur', paint);

        return { reset, focus: () => input.focus(), stop: () => clearInterval(tick) };
    })();

    function switchAuthTab(mode) {
        const isLogin = mode === 'login';
        const isRegister = mode === 'register';
        const isForgot = mode === 'forgot';
        const isResetOtp = mode === 'reset-otp';
        const isResetNewpass = mode === 'reset-newpass';

        tabLoginBtn.classList.toggle('active', isLogin || isForgot || isResetOtp || isResetNewpass);
        tabLoginBtn.setAttribute('aria-selected', String(isLogin));
        tabRegisterBtn.classList.toggle('active', isRegister);
        tabRegisterBtn.setAttribute('aria-selected', String(isRegister));

        loginFormEl.style.display = isLogin ? 'flex' : 'none';
        registerFormEl.style.display = isRegister ? 'flex' : 'none';
        forgotFormEl.style.display = isForgot ? 'flex' : 'none';
        resetOtpStepEl.style.display = isResetOtp ? 'flex' : 'none';
        resetNewpassFormEl.style.display = isResetNewpass ? 'flex' : 'none';
        const socialSectionEl = document.getElementById('social-auth-section');
        if (socialSectionEl) socialSectionEl.style.display = (isLogin || isRegister) ? 'flex' : 'none';

        if (!isResetOtp) otpController.stop();

        if (isForgot) {
            forgotValidator.resetValidation();
            const forgotBtn = document.getElementById('forgot-submit-btn');
            if (forgotBtn) { forgotBtn.classList.remove('is-done'); forgotBtn.textContent = 'Tiếp tục →'; }
            authTitleEl.textContent = 'Quên mật khẩu';
            authHeadingEl.textContent = 'Nhập email hoặc số điện thoại đã đăng ký để chuyển sang trang đặt lại mật khẩu.';
        } else if (isResetOtp) {
            authTitleEl.textContent = 'Reset Password';
            authHeadingEl.textContent = 'Xác minh danh tính trước khi tạo mật khẩu mới cho tài khoản.';
            const generatedCode = otpController.reset();
            dispatchOtpToRecipient(generatedCode);
            setTimeout(() => otpController.focus(), 60);
        } else if (isResetNewpass) {
            newpassValidator.resetValidation();
            const saveBtn = document.getElementById('reset-save-btn');
            if (saveBtn) { saveBtn.classList.remove('is-done'); saveBtn.textContent = 'Cập nhật mật khẩu'; }
            document.getElementById('reset-pass1').value = '';
            document.getElementById('reset-pass2').value = '';
            authTitleEl.textContent = 'Tạo mật khẩu mới';
            authHeadingEl.textContent = pendingResetAccount
                ? `Đặt mật khẩu mới cho tài khoản ${pendingResetAccount.name}`
                : 'Nhập mật khẩu mới cho tài khoản Tơ Studio của bạn.';
        } else if (isLogin) {
            authTitleEl.textContent = 'Đăng nhập';
            authHeadingEl.textContent = 'Chào mừng bạn quay trở lại Tơ Studio.';
        } else {
            authTitleEl.textContent = 'Đăng ký';
            authHeadingEl.textContent = 'Chỉ mất khoảng một phút để trở thành thành viên Tơ Studio';
        }
    }

    function fillSavedLoginIdentity() {
        const savedIdentifier = localStorage.getItem('to_studio_remembered_login') || '';
        const loginInput = document.getElementById('login-email');
        const loginPass = document.getElementById('login-pass');
        if (loginInput) loginInput.value = savedIdentifier;
        if (loginPass) loginPass.value = '';
        if (loginRememberBtn) loginRememberBtn.setAttribute('aria-checked', String(Boolean(savedIdentifier) || true));
    }

    window.openAuthModal = function (mode = 'login') {
        loginValidator.resetValidation();
        registerValidator.resetValidation();
        forgotValidator.resetValidation();
        newpassValidator.resetValidation();
        const regBtn = document.getElementById('reg-submit-btn');
        const loginBtn = document.getElementById('login-submit-btn');
        const forgotBtn = document.getElementById('forgot-submit-btn');
        if (regBtn) { regBtn.classList.remove('is-done'); regBtn.textContent = 'Đăng ký'; }
        if (loginBtn) { loginBtn.classList.remove('is-done'); loginBtn.textContent = 'Đăng nhập'; }
        if (forgotBtn) { forgotBtn.classList.remove('is-done'); forgotBtn.textContent = 'Tiếp tục →'; }

        if (mode === 'login') fillSavedLoginIdentity();
        switchAuthTab(mode);
        authOverlayEl.classList.add('open');
        document.body.style.overflow = 'hidden';
    };

    function closeAuthModal(markGuest = false) {
        otpController.stop();
        authOverlayEl.classList.remove('open');
        document.body.style.overflow = '';
        if (markGuest) sessionStorage.setItem('to_studio_guest_dismissed', '1');
    }

    tabLoginBtn.addEventListener('click', () => switchAuthTab('login'));
    tabRegisterBtn.addEventListener('click', () => switchAuthTab('register'));
    document.getElementById('auth-close').addEventListener('click', () => closeAuthModal(true));
    document.getElementById('auth-guest-btn').addEventListener('click', () => {
        closeAuthModal(true);
        window.showToast('✓ Bạn đang xem cửa hàng với tư cách Khách');
    });
    authOverlayEl.addEventListener('click', e => { if (e.target === authOverlayEl) closeAuthModal(true); });

    document.getElementById('forgot-pass-link').addEventListener('click', e => {
        e.preventDefault();
        const currentLoginVal = document.getElementById('login-email').value.trim();
        switchAuthTab('forgot');
        const forgotInput = document.getElementById('forgot-identity');
        if (currentLoginVal) { forgotInput.value = currentLoginVal; forgotInput.dispatchEvent(new Event('input')); }
        setTimeout(() => forgotInput.focus(), 50);
    });
    document.getElementById('back-to-login-btn').addEventListener('click', () => {
        switchAuthTab('login');
        setTimeout(() => document.getElementById('login-email').focus(), 50);
    });
    document.getElementById('otp-back-btn').addEventListener('click', () => {
        switchAuthTab('forgot');
        setTimeout(() => document.getElementById('forgot-identity').focus(), 50);
    });

    function loadOtpGatewayConfig() {
        const saved = JSON.parse(localStorage.getItem('to_studio_otp_gateway') || '{}');
        const cfg = {
            publicKey: saved.publicKey || 'ZEizyS61klqWeaNii',
            serviceId: saved.serviceId || 'service_ibncgs',
            templateId: saved.templateId || 'template_f70fgr8',
            smsWebhook: saved.smsWebhook || ''
        };
        const pk = document.getElementById('ejs-public-key');
        const sid = document.getElementById('ejs-service-id');
        const tid = document.getElementById('ejs-template-id');
        const sms = document.getElementById('sms-webhook-url');
        if (pk) pk.value = cfg.publicKey;
        if (sid) sid.value = cfg.serviceId;
        if (tid) tid.value = cfg.templateId;
        if (sms) sms.value = cfg.smsWebhook;
        return cfg;
    }

    document.getElementById('save-otp-gateway-btn').addEventListener('click', () => {
        const cfg = {
            publicKey: document.getElementById('ejs-public-key').value.trim(),
            serviceId: document.getElementById('ejs-service-id').value.trim(),
            templateId: document.getElementById('ejs-template-id').value.trim(),
            smsWebhook: document.getElementById('sms-webhook-url').value.trim()
        };
        localStorage.setItem('to_studio_otp_gateway', JSON.stringify(cfg));
        window.showToast('✓ Đã lưu cấu hình cổng gửi OTP');
    });

    async function dispatchOtpToRecipient(otpCode) {
        const cfg = loadOtpGatewayConfig();
        const rawContact = document.getElementById('forgot-identity').value.trim()
            || (pendingResetAccount && (pendingResetAccount.email || pendingResetAccount.phone))
            || '';
        const userName = (pendingResetAccount && pendingResetAccount.name) || 'Quý khách';
        const isEmail = rawContact.includes('@');

        if (isEmail && cfg.publicKey && cfg.serviceId && cfg.templateId && window.emailjs) {
            try {
                window.emailjs.init({ publicKey: cfg.publicKey });
                await window.emailjs.send(cfg.serviceId, cfg.templateId, {
                    to_email: rawContact, to_name: userName, otp_code: otpCode, app_name: 'Tơ Studio'
                });
                window.showToast(`✓ Đã gửi mã OTP thật tới email ${maskContactTarget(rawContact)}`);
                return;
            } catch (err) {
                window.showToast(`⚠ Lỗi gửi EmailJS · Dùng mã dự phòng: ${otpCode}`);
                return;
            }
        }
        if (!isEmail && cfg.smsWebhook) {
            try {
                const res = await fetch(cfg.smsWebhook, {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ phone: rawContact, otp_code: otpCode, customer_name: userName })
                });
                if (res.ok) { window.showToast(`✓ Đã gửi SMS/ZNS OTP tới ${maskContactTarget(rawContact)}`); return; }
            } catch (_) { }
        }
        const statusHint = document.getElementById('otp-delivery-status');
        if (statusHint) statusHint.style.display = 'inline-flex';
        window.showToast(`✓ Mã OTP dự phòng của bạn là: ${otpCode}`);
    }

    document.getElementById('otp-resend-btn').addEventListener('click', () => {
        const newCode = otpController.reset();
        otpController.focus();
        dispatchOtpToRecipient(newCode);
    });

    forgotFormEl.addEventListener('submit', e => {
        e.preventDefault();
        if (!forgotValidator.validateOnSubmit()) return;
        const rawVal = document.getElementById('forgot-identity').value.trim();
        const cleanedPhone = rawVal.replace(/[\s.-]/g, '');
        const users = JSON.parse(localStorage.getItem('to_studio_users') || '[]');
        const matched = users.find(u =>
            (u.email && u.email.toLowerCase() === rawVal.toLowerCase()) ||
            (u.phone && u.phone.replace(/[\s.-]/g, '') === cleanedPhone)
        );
        if (!matched) {
            const wrap = forgotFormEl.querySelector('[data-field="forgot-identity"]');
            document.getElementById('forgot-identity-ms').textContent = 'Email hoặc số điện thoại này chưa đăng ký tại Tơ Studio';
            wrap.classList.remove('is-good', 'is-shake');
            wrap.classList.add('is-bad');
            void wrap.offsetWidth;
            wrap.classList.add('is-shake');
            document.getElementById('forgot-identity').focus();
            return;
        }
        pendingResetAccount = matched;
        document.getElementById('otp-target-mask').textContent = maskContactTarget(rawVal);
        switchAuthTab('reset-otp');
    });

    resetNewpassFormEl.addEventListener('submit', e => {
        e.preventDefault();
        const saveBtn = document.getElementById('reset-save-btn');
        if (saveBtn.classList.contains('is-done')) return;
        if (!newpassValidator.validateOnSubmit()) return;

        const newPass = document.getElementById('reset-pass1').value;
        if (pendingResetAccount) {
            const users = JSON.parse(localStorage.getItem('to_studio_users') || '[]');
            const idx = users.findIndex(u => u.id === pendingResetAccount.id || u.email === pendingResetAccount.email);
            if (idx >= 0) {
                users[idx].pass = newPass;
                localStorage.setItem('to_studio_users', JSON.stringify(users));
            }
            const loginTarget = pendingResetAccount.email || pendingResetAccount.phone || '';
            localStorage.setItem('to_studio_remembered_login', loginTarget);
        }
        if (typeof window.resetFailedLoginAttempts === 'function') window.resetFailedLoginAttempts();
        saveBtn.classList.add('is-done');
        saveBtn.textContent = '✓ Đặt lại mật khẩu thành công!';
        window.showToast('✓ Mật khẩu đã được cập nhật · Vui lòng đăng nhập lại');

        setTimeout(() => {
            fillSavedLoginIdentity();
            switchAuthTab('login');
            setTimeout(() => document.getElementById('login-pass').focus(), 60);
        }, prefersReducedMotion ? 0 : 750);
    });

    loginFormEl.addEventListener('submit', e => {
        e.preventDefault();
        const loginBtn = document.getElementById('login-submit-btn');
        if (loginBtn.classList.contains('is-done')) return;
        if (!loginValidator.validateOnSubmit()) return;

        const identifier = document.getElementById('login-email').value.trim();
        const pass = document.getElementById('login-pass').value;
        const users = JSON.parse(localStorage.getItem('to_studio_users') || '[]');
        const account = users.find(u =>
            (u.email && u.email.toLowerCase() === identifier.toLowerCase()) ||
            (u.phone && u.phone.replace(/[\s.-]/g, '') === identifier.replace(/[\s.-]/g, ''))
        );

        if (!account) {
            window.showToast('Tài khoản chưa có trên hệ thống · Bạn cần đăng ký để được mua sản phẩm!');
            switchAuthTab('register');
            if (identifier.includes('@')) document.getElementById('reg-email').value = identifier;
            else document.getElementById('reg-phone').value = identifier;
            document.getElementById('reg-name').focus();
            return;
        }
        if ((account.status || 'Hoạt động') === 'Tạm khóa') {
            window.showToast('Tài khoản của bạn đang bị tạm khóa. Vui lòng liên hệ Tơ Studio!');
            return;
        }
        if (account.pass !== pass) {
            const lockRes = typeof window.recordFailedLoginAttempt === 'function'
                ? window.recordFailedLoginAttempt()
                : { locked: false, remaining: 4 };
            const passInput = document.getElementById('login-pass');
            if (passInput) passInput.value = '';
            if (lockRes.locked) {
                window.showToast('Đã nhập sai mật khẩu 5 lần · Tạm khóa đăng nhập 30 giây');
                return;
            }
            const passWrap = loginFormEl.querySelector('[data-field="login-pass"]');
            document.getElementById('login-pass-ms').textContent = `Mật khẩu chưa chính xác (còn ${lockRes.remaining} lần thử trước khi tạm khóa 30 giây)`;
            passWrap.classList.remove('is-good', 'is-shake');
            passWrap.classList.add('is-bad');
            void passWrap.offsetWidth;
            passWrap.classList.add('is-shake');
            if (passInput) passInput.focus();
            return;
        }

        if (typeof window.resetFailedLoginAttempts === 'function') window.resetFailedLoginAttempts();
        const rememberMe = loginRememberBtn.getAttribute('aria-checked') === 'true';
        if (rememberMe) localStorage.setItem('to_studio_remembered_login', identifier);
        else localStorage.removeItem('to_studio_remembered_login');

        loginBtn.classList.add('is-done');
        loginBtn.textContent = 'Chào mừng bạn quay trở lại!';
        setCurrentUser(account);

        setTimeout(() => {
            closeAuthModal(false);
            window.showToast(`✓ Đăng nhập thành công · Xin chào ${account.name}!`);
        }, prefersReducedMotion ? 0 : 550);
    });

    registerFormEl.addEventListener('submit', e => {
        e.preventDefault();
        const regBtn = document.getElementById('reg-submit-btn');
        if (regBtn.classList.contains('is-done')) return;
        if (!registerValidator.validateOnSubmit()) return;

        const name = document.getElementById('reg-name').value.trim();
        const email = document.getElementById('reg-email').value.trim();
        const phone = document.getElementById('reg-phone').value.trim();
        const pass = document.getElementById('reg-pass').value;

        const users = JSON.parse(localStorage.getItem('to_studio_users') || '[]');
        if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
            window.showToast('Email này đã được đăng ký, vui lòng đăng nhập!');
            switchAuthTab('login');
            document.getElementById('login-email').value = email;
            return;
        }

        const now = new Date();
        const pad = n => String(n).padStart(2, '0');
        const createdAt = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
        const newUser = { id: 'MB-' + (100 + users.length + 1), name, email, phone, pass, status: 'Hoạt động', createdAt };
        users.push(newUser);
        localStorage.setItem('to_studio_users', JSON.stringify(users));
        localStorage.setItem('to_studio_remembered_login', email);

        regBtn.classList.add('is-done');
        regBtn.textContent = 'Đăng ký thành công! Chào mừng bạn';
        setCurrentUser(newUser);

        setTimeout(() => {
            closeAuthModal(false);
            window.showToast(`✓ Đăng ký thành công · Chào mừng ${name}!`);
        }, prefersReducedMotion ? 0 : 650);
    });

    // ── Shopee-style Profile Modal (Gốc từ Web_Test.html) ──
    const profileOverlayEl = document.getElementById('profile-overlay');
    let tempAvatarDataUrl = '';
    let editingPhone = false, editingEmail = false, editingDob = false;

    function maskPhonePrefix3(rawPhone) {
        const digits = String(rawPhone || '').replace(/\D/g, '');
        if (!digits) return '';
        if (digits.length <= 3) return digits;
        return digits.slice(0, 3) + '*'.repeat(digits.length - 3);
    }
    function maskEmailShopee(rawEmail) {
        const val = String(rawEmail || '').trim();
        if (!val || !val.includes('@')) return val || '—';
        const [local, domain] = val.split('@');
        const prefix = local.slice(0, Math.min(2, local.length));
        return prefix + '*'.repeat(Math.max(6, local.length - prefix.length)) + '@' + domain;
    }
    function maskDobShopee(dob) {
        if (!dob) return '**/**/1995';
        const parts = dob.split('-');
        return parts.length === 3 ? `**/**/${parts[0]}` : dob;
    }

    function updateUserRecord(updater) {
        const current = getCurrentUser();
        if (!current) return null;
        const users = JSON.parse(localStorage.getItem('to_studio_users') || '[]');
        const idx = users.findIndex(u =>
            (current.id && u.id === current.id) ||
            (current.email && u.email && u.email.toLowerCase() === current.email.toLowerCase())
        );
        const updated = updater({ ...current });
        if (idx >= 0) {
            users[idx] = { ...users[idx], ...updated };
            localStorage.setItem('to_studio_users', JSON.stringify(users));
        }
        setCurrentUser(updated);
        return updated;
    }

    function renderAvatarHtml(user, avatarUrl) {
        const imgSrc = avatarUrl || (user && user.avatar) || '';
        return imgSrc ? `<img src="${imgSrc}" alt="${user.name || 'Avatar'}">` : ((user && user.name) || 'T').trim().charAt(0).toUpperCase();
    }

    function renderAccountTab(tabName) {
        const user = getCurrentUser();
        if (!user) return;
        document.querySelectorAll('[data-acc-tab]').forEach(btn => btn.classList.toggle('active', btn.dataset.accTab === tabName));
        const titleEl = document.getElementById('acc-panel-title');
        const subEl = document.getElementById('acc-panel-sub');
        const contentEl = document.getElementById('acc-panel-content');
        document.getElementById('acc-side-name').textContent = user.username || user.name || 'Thành viên';
        document.getElementById('acc-side-avatar').innerHTML = renderAvatarHtml(user, tempAvatarDataUrl);

        if (tabName === 'profile') {
            titleEl.textContent = 'Hồ Sơ Của Tôi';
            subEl.textContent = 'Quản lý thông tin hồ sơ để bảo mật tài khoản';
            const username = user.username || (user.email ? user.email.split('@')[0] : (user.id || 'member'));
            const maskedPhone = maskPhonePrefix3(user.phone);
            const gender = user.gender || 'Nam';
            contentEl.innerHTML = `
                <div class="acc-profile-body">
                    <form id="acc-profile-form" class="acc-form-grid">
                        <div class="acc-label">Tên đăng nhập</div>
                        <div class="acc-val-row"><strong>${username}</strong></div>
                        <div class="acc-label">Tên</div>
                        <div class="acc-val-row"><input type="text" class="acc-input" id="acc-inp-name" value="${(user.name || '').replace(/"/g, '&quot;')}" required></div>
                        <div class="acc-label">Email</div>
                        <div class="acc-val-row">
                            ${editingEmail ? `<input type="email" class="acc-input" id="acc-inp-email" value="${(user.email || '').replace(/"/g, '&quot;')}" required>` : `<span>${maskEmailShopee(user.email)}</span><button type="button" class="acc-link-btn" id="acc-edit-email-btn">Thay Đổi</button>`}
                        </div>
                        <div class="acc-label">Số điện thoại</div>
                        <div class="acc-val-row">
                            ${editingPhone ? `<input type="tel" class="acc-input" id="acc-inp-phone" placeholder="Nhập số điện thoại (VD: 0908123456)" value="${(user.phone || '').replace(/"/g, '&quot;')}">` : (maskedPhone ? `<span>${maskedPhone}</span><button type="button" class="acc-link-btn" id="acc-edit-phone-btn">Thay Đổi</button>` : `<button type="button" class="acc-link-btn" id="acc-edit-phone-btn">Thêm</button>`)}
                        </div>
                        <div class="acc-label">Giới tính</div>
                        <div class="acc-val-row">
                            <div class="acc-radios">
                                <label class="acc-radio"><input type="radio" name="acc-gender" value="Nam" ${gender === 'Nam' ? 'checked' : ''}> Nam</label>
                                <label class="acc-radio"><input type="radio" name="acc-gender" value="Nữ" ${gender === 'Nữ' ? 'checked' : ''}> Nữ</label>
                                <label class="acc-radio"><input type="radio" name="acc-gender" value="Khác" ${gender === 'Khác' ? 'checked' : ''}> Khác</label>
                            </div>
                        </div>
                        <div class="acc-label">Ngày sinh</div>
                        <div class="acc-val-row">
                            ${editingDob ? `<input type="date" class="acc-input" id="acc-inp-dob" value="${user.dob || '1998-01-01'}">` : `<span>${maskDobShopee(user.dob)}</span><button type="button" class="acc-link-btn" id="acc-edit-dob-btn">Thay Đổi</button>`}
                        </div>
                        <div></div>
                        <div class="acc-val-row" style="margin-top:6px;"><button type="submit" class="acc-save-btn">Lưu</button></div>
                    </form>
                    <div class="acc-avatar-col">
                        <div class="acc-big-avatar" id="acc-big-avatar">${renderAvatarHtml(user, tempAvatarDataUrl)}</div>
                        <input type="file" id="acc-avatar-file" accept=".jpg,.jpeg,.png" style="display:none">
                        <button type="button" class="acc-choose-img-btn" id="acc-choose-img-btn">Chọn Ảnh</button>
                        <div class="acc-img-hint">Dụng lượng file tối đa 1 MB<br>Định dạng: .JPEG, .PNG</div>
                    </div>
                </div>
            `;
            const editPhoneBtn = document.getElementById('acc-edit-phone-btn');
            if (editPhoneBtn) editPhoneBtn.addEventListener('click', () => { editingPhone = true; renderAccountTab('profile'); });
            const editEmailBtn = document.getElementById('acc-edit-email-btn');
            if (editEmailBtn) editEmailBtn.addEventListener('click', () => { editingEmail = true; renderAccountTab('profile'); });
            const editDobBtn = document.getElementById('acc-edit-dob-btn');
            if (editDobBtn) editDobBtn.addEventListener('click', () => { editingDob = true; renderAccountTab('profile'); });

            const chooseImgBtn = document.getElementById('acc-choose-img-btn');
            const fileInput = document.getElementById('acc-avatar-file');
            chooseImgBtn.addEventListener('click', () => fileInput.click());
            fileInput.addEventListener('change', e => {
                const file = e.target.files && e.target.files[0];
                if (!file) return;
                if (file.size > 1024 * 1024) { window.showToast('Ảnh vượt quá 1 MB, vui lòng chọn ảnh nhỏ hơn!'); return; }
                const reader = new FileReader();
                reader.onload = ev => {
                    tempAvatarDataUrl = ev.target.result;
                    document.getElementById('acc-big-avatar').innerHTML = `<img src="${tempAvatarDataUrl}" alt="Avatar">`;
                    document.getElementById('acc-side-avatar').innerHTML = `<img src="${tempAvatarDataUrl}" alt="Avatar">`;
                };
                reader.readAsDataURL(file);
            });

            document.getElementById('acc-profile-form').addEventListener('submit', e => {
                e.preventDefault();
                const newName = document.getElementById('acc-inp-name').value.trim();
                if (!newName) { window.showToast('Vui lòng nhập tên hiển thị!'); return; }
                const phoneInput = document.getElementById('acc-inp-phone');
                const emailInput = document.getElementById('acc-inp-email');
                const dobInput = document.getElementById('acc-inp-dob');
                const selectedGender = document.querySelector('input[name="acc-gender"]:checked')?.value || 'Nam';
                updateUserRecord(u => ({
                    ...u,
                    name: newName,
                    phone: phoneInput ? phoneInput.value.trim() : (user.phone || ''),
                    email: emailInput ? emailInput.value.trim() : (user.email || ''),
                    gender: selectedGender,
                    dob: dobInput ? dobInput.value : (user.dob || ''),
                    avatar: tempAvatarDataUrl || u.avatar || ''
                }));
                editingPhone = editingEmail = editingDob = false;
                renderAccountTab('profile');
                window.showToast('✓ Đã cập nhật hồ sơ thành công!');
            });
        } else if (tabName === 'address') {
            titleEl.textContent = 'Địa Chỉ Của Tôi';
            subEl.textContent = 'Địa chỉ nhận hàng mặc định khi đặt đơn tại Tơ Studio';
            contentEl.innerHTML = `
                <form id="acc-address-form" class="acc-form-grid">
                    <div class="acc-label">Người nhận</div>
                    <div class="acc-val-row"><strong>${user.name || '—'} · ${maskPhonePrefix3(user.phone) || 'Chưa có SĐT'}</strong></div>
                    <div class="acc-label">Địa chỉ nhận hàng</div>
                    <div class="acc-val-row"><input type="text" class="acc-input" id="acc-inp-address" style="max-width:440px;" placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành..." value="${(user.address || '').replace(/"/g, '&quot;')}"></div>
                    <div></div>
                    <div class="acc-val-row"><button type="submit" class="acc-save-btn">Lưu Địa Chỉ</button></div>
                </form>
            `;
            document.getElementById('acc-address-form').addEventListener('submit', e => {
                e.preventDefault();
                const addr = document.getElementById('acc-inp-address').value.trim();
                updateUserRecord(u => ({ ...u, address: addr }));
                const cartAddrInput = document.getElementById('cust-address');
                if (cartAddrInput) cartAddrInput.value = addr;
                window.showToast('✓ Đã lưu địa chỉ nhận hàng!');
            });
        } else if (tabName === 'password') {
            titleEl.textContent = 'Đổi Mật Khẩu';
            subEl.textContent = 'Để bảo mật tài khoản, vui lòng không chia sẻ mật khẩu cho người khác';
            contentEl.innerHTML = `
                <form id="acc-pass-form" class="acc-form-grid">
                    <div class="acc-label">Mật khẩu hiện tại</div>
                    <div class="acc-val-row"><input type="password" class="acc-input" id="acc-old-pass" required></div>
                    <div class="acc-label">Mật khẩu mới</div>
                    <div class="acc-val-row"><input type="password" class="acc-input" id="acc-new-pass" placeholder="Tối thiểu 8 ký tự, gồm ít nhất 1 chữ số" required></div>
                    <div class="acc-label">Xác nhận mật khẩu</div>
                    <div class="acc-val-row"><input type="password" class="acc-input" id="acc-cfm-pass" required></div>
                    <div></div>
                    <div class="acc-val-row"><button type="submit" class="acc-save-btn">Xác Nhận</button></div>
                </form>
            `;
            document.getElementById('acc-pass-form').addEventListener('submit', e => {
                e.preventDefault();
                const oldP = document.getElementById('acc-old-pass').value;
                const newP = document.getElementById('acc-new-pass').value;
                const cfmP = document.getElementById('acc-cfm-pass').value;
                if (user.pass && oldP !== user.pass) { window.showToast('Mật khẩu hiện tại không đúng!'); return; }
                if (newP.length < 8 || !/\d/.test(newP)) { window.showToast('Mật khẩu mới cần tối thiểu 8 ký tự và có ít nhất 1 chữ số!'); return; }
                if (newP !== cfmP) { window.showToast('Xác nhận mật khẩu chưa khớp!'); return; }
                updateUserRecord(u => ({ ...u, pass: newP }));
                e.target.reset();
                window.showToast('✓ Đổi mật khẩu thành công!');
            });
        } else if (tabName === 'orders') {
            titleEl.textContent = 'Đơn Mua';
            subEl.textContent = 'Theo dõi lịch sử các đơn hàng đã đặt tại Tơ Studio';
            const orders = JSON.parse(localStorage.getItem('to_studio_orders') || '[]');
            const myOrders = orders.filter(o =>
                (user.email && o.customerEmail && o.customerEmail.toLowerCase() === user.email.toLowerCase()) ||
                (user.phone && o.customerPhone && o.customerPhone.replace(/\D/g, '') === user.phone.replace(/\D/g, ''))
            );
            contentEl.innerHTML = !myOrders.length
                ? `<p style="padding:36px 0; text-align:center; color:var(--ink-soft);">Bạn chưa có đơn hàng nào.</p>`
                : myOrders.map(o => `
                    <div class="acc-order-card">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                            <strong>Mã đơn: ${o.id} <span style="font-weight:400; color:var(--ink-soft); font-size:12.5px;">· ${o.date}</span></strong>
                            <span style="color:#EE4D2D; font-weight:600; font-size:13px;">${o.status}</span>
                        </div>
                        <div style="font-size:13.5px; color:var(--ink-soft); margin-bottom:8px;">
                            ${(o.items || []).map(it => `${it.name} (Size ${it.size}) × ${it.qty}`).join(' · ')}
                        </div>
                        <div style="text-align:right; font-size:14px;">
                            Thành tiền: <strong style="color:#EE4D2D; font-size:16px;">${(o.total || 0).toLocaleString('vi-VN')}đ</strong>
                        </div>
                    </div>`).join('');
        }
    }

    function openProfileModal(user) {
        if (!user) return;
        tempAvatarDataUrl = user.avatar || '';
        editingPhone = editingEmail = editingDob = false;
        renderAccountTab('profile');
        profileOverlayEl.classList.add('open');
        document.body.style.overflow = 'hidden';
    }

    function closeProfileModal() {
        profileOverlayEl.classList.remove('open');
        document.body.style.overflow = '';
    }

    document.querySelectorAll('[data-acc-tab]').forEach(btn => btn.addEventListener('click', () => renderAccountTab(btn.dataset.accTab)));
    document.getElementById('acc-notice-close').addEventListener('click', () => { document.getElementById('acc-notice-banner').style.display = 'none'; });
    document.getElementById('profile-close').addEventListener('click', closeProfileModal);
    profileOverlayEl.addEventListener('click', e => { if (e.target === profileOverlayEl) closeProfileModal(); });

    document.getElementById('profile-logout-btn').addEventListener('click', () => {
        const user = getCurrentUser();
        if (user && !localStorage.getItem('to_studio_remembered_login')) {
            localStorage.setItem('to_studio_remembered_login', user.email || user.phone || '');
        }
        setCurrentUser(null);
        ['cust-name', 'cust-phone', 'cust-email', 'cust-address'].forEach(id => {
            const el = document.getElementById(id);
            if (el) el.value = '';
        });
        fillSavedLoginIdentity();
        closeProfileModal();
        if (typeof window.closeDrawer === 'function') window.closeDrawer(); // <-- Chèn thêm dòng này
        window.showToast('Đã đăng xuất');
    });

    document.getElementById('user-account-btn').addEventListener('click', () => {
        const user = getCurrentUser();
        if (user) openProfileModal(user);
        else openAuthModal('login');
    });

    // ── Khóa tạm thời 30 giây sau 5 lần nhập sai mật khẩu (DÙNG CHUNG KEY to_studio_login_lock_state_v1 VỚI Web_Test.html) ──
    (function initLoginLockout() {
        const MAX_ATTEMPTS = 5;
        const LOCK_SECONDS = 30;
        const STORAGE_KEY = 'to_studio_login_lock_state_v1';

        const lockScreenEl = document.getElementById('login-lockout-screen');
        const dialEl = document.getElementById('u067-dial');
        const timeEl = document.getElementById('u067-time');
        const descEl = document.getElementById('u067-desc');
        const signInAgainBtn = document.getElementById('u067-signin-again');
        const resetLinkBtn = document.getElementById('u067-reset-link');
        const headerBlockEl = document.querySelector('.auth-header-block');
        const tabsEl = document.querySelector('.auth-tabs');

        if (!loginFormEl || !lockScreenEl) return;

        let rafId = 0;
        let lastShown = '';

        function loadLockState() {
            try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || { fails: 0, unlockAt: 0 }; }
            catch (_) { return { fails: 0, unlockAt: 0 }; }
        }
        function saveLockState(state) {
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) { }
        }

        function renderDigits(str) {
            if (str === lastShown) return;
            if (timeEl.children.length !== str.length) {
                timeEl.innerHTML = str.split('').map(c => {
                    if (c < '0' || c > '9') return '<b>' + c + '</b>';
                    let h = '';
                    for (let n = 0; n < 10; n++) h += '<i>' + n + '</i>';
                    return '<span style="--d:' + c + '">' + h + '</span>';
                }).join('');
            } else {
                str.split('').forEach((c, idx) => {
                    if (c >= '0' && c <= '9') timeEl.children[idx].style.setProperty('--d', c);
                });
            }
            lastShown = str;
        }

        function showUnlockedState() {
            lockScreenEl.classList.add('is-open');
            signInAgainBtn.setAttribute('aria-disabled', 'false');
            descEl.innerHTML = 'Vì lý do bảo mật, hãy kiểm tra kỹ<br>mật khẩu trước khi đăng nhập lại.';
        }

        function tickLockout() {
            const state = loadLockState();
            const leftSec = Math.max(0, (state.unlockAt - Date.now()) / 1000);
            const ceilSec = Math.ceil(leftSec);
            dialEl.style.setProperty('--p', (leftSec / LOCK_SECONDS).toFixed(4));
            renderDigits('0:' + ('0' + ceilSec).slice(-2));
            dialEl.setAttribute('aria-label', 'Còn ' + ceilSec + ' giây');
            if (leftSec <= 0) { showUnlockedState(); return; }
            rafId = requestAnimationFrame(tickLockout);
        }

        function activateLockScreen() {
            cancelAnimationFrame(rafId);
            loginFormEl.style.display = 'none';
            if (headerBlockEl) headerBlockEl.style.display = 'none';
            if (tabsEl) tabsEl.style.display = 'none';
            lockScreenEl.classList.add('is-active');
            lockScreenEl.classList.remove('is-open');
            signInAgainBtn.setAttribute('aria-disabled', 'true');
            descEl.innerHTML = 'Tạm khóa 30 giây do nhập sai mật khẩu 5 lần liên tiếp.<br>Bạn có thể thử lại khi hết thời gian đếm ngược.';
            rafId = requestAnimationFrame(tickLockout);
        }

        function exitLockScreenToLogin() {
            cancelAnimationFrame(rafId);
            saveLockState({ fails: 0, unlockAt: 0 });
            lockScreenEl.classList.remove('is-active', 'is-open');
            if (headerBlockEl) headerBlockEl.style.display = '';
            if (tabsEl) tabsEl.style.display = '';
            loginFormEl.style.display = 'flex';
            const passWrap = loginFormEl.querySelector('[data-field="login-pass"]');
            if (passWrap) passWrap.classList.remove('is-bad', 'is-good', 'is-shake');
            const passInput = document.getElementById('login-pass');
            if (passInput) { passInput.value = ''; passInput.focus(); }
        }

        signInAgainBtn.addEventListener('click', () => {
            if (signInAgainBtn.getAttribute('aria-disabled') === 'false') exitLockScreenToLogin();
        });

        resetLinkBtn.addEventListener('click', () => {
            cancelAnimationFrame(rafId);
            lockScreenEl.classList.remove('is-active');
            if (headerBlockEl) headerBlockEl.style.display = '';
            if (tabsEl) tabsEl.style.display = '';
            const loginEmailVal = (document.getElementById('login-email')?.value || '').trim();
            const forgotInput = document.getElementById('forgot-identity');
            if (forgotInput && loginEmailVal) forgotInput.value = loginEmailVal;
            switchAuthTab('forgot');
        });

        window.recordFailedLoginAttempt = function () {
            const state = loadLockState();
            const nextFails = (state.fails || 0) + 1;
            if (nextFails >= MAX_ATTEMPTS) {
                saveLockState({ fails: nextFails, unlockAt: Date.now() + LOCK_SECONDS * 1000 });
                activateLockScreen();
                return { locked: true, remaining: 0 };
            } else {
                saveLockState({ fails: nextFails, unlockAt: 0 });
                return { locked: false, remaining: MAX_ATTEMPTS - nextFails };
            }
        };

        window.resetFailedLoginAttempts = function () {
            saveLockState({ fails: 0, unlockAt: 0 });
        };

        const origSwitchAuthTab = switchAuthTab;
        switchAuthTab = function (mode) {
            origSwitchAuthTab.apply(this, arguments);
            const state = loadLockState();
            if (mode === 'login' && state.unlockAt > Date.now()) {
                activateLockScreen();
            } else {
                cancelAnimationFrame(rafId);
                lockScreenEl.classList.remove('is-active');
                if (headerBlockEl) headerBlockEl.style.display = '';
                if (tabsEl) tabsEl.style.display = '';
            }
        };

        window.addEventListener('storage', e => {
            if (e.key === STORAGE_KEY) {
                const state = loadLockState();
                if (authOverlayEl.classList.contains('open')) {
                    if (state.unlockAt > Date.now()) activateLockScreen();
                    else if (lockScreenEl.classList.contains('is-active')) showUnlockedState();
                }
            }
        });

        renderDigits('0:30');
    })();

    // ── Social Sign-in Controller (#402 gốc từ Web_Test.html) ──
    (function initSocialSignIn() {
        const root = document.getElementById('u402-social-root');
        if (!root) return;
        const rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const st = root.querySelector('.u402-st');
        const live = root.querySelector('.u402-live');
        const bs = Array.from(st.querySelectorAll('.u402-b'));

        bs.forEach(b => {
            const s = document.createElement('span');
            s.className = 'u402-ss';
            s.setAttribute('aria-hidden', 'true');
            s.innerHTML = '<i><svg viewBox="0 0 18 18"><path d="M4 9.4l3.2 3.1L14 5.6"/></svg></i><em><span>Đang chuyển hướng…</span><span>Đã kết nối</span></em>';
            b.querySelector('.u402-lb').appendChild(s);
        });

        function resetButtons(selectedIdx) {
            bs[selectedIdx].classList.remove('is-ok', 'is-pick');
            bs.forEach((o, k) => {
                o.style.setProperty('--y', '0px');
                o.style.setProperty('--d', Math.max(0, Math.abs(k - selectedIdx) - 1));
                o.classList.remove('is-gone');
                o.removeAttribute('tabindex');
                o.removeAttribute('aria-hidden');
            });
            setTimeout(() => {
                st.classList.remove('is-pick');
                bs.forEach(o => { o.style.removeProperty('--y'); o.style.removeProperty('--d'); });
            }, rm ? 0 : 400);
        }

        function getGoogleSignInUrl() {
            const clientId = (localStorage.getItem('to_studio_google_client_id') || '').trim();
            const isHttp = /^https?:$/.test(window.location.protocol);
            if (clientId && isHttp) {
                const redirectUri = window.location.origin + window.location.pathname;
                const params = new URLSearchParams({
                    client_id: clientId, redirect_uri: redirectUri, response_type: 'token',
                    scope: 'openid email profile', prompt: 'select_account'
                });
                return 'https://accounts.google.com/o/oauth2/v2/auth?' + params.toString();
            }
            return 'https://accounts.google.com/AccountChooser?continue=https%3A%2F%2Fmyaccount.google.com%2F&service=accountsettings';
        }

        if (window.location.hash && window.location.hash.includes('access_token=')) {
            const hashParams = new URLSearchParams(window.location.hash.slice(1));
            const accessToken = hashParams.get('access_token');
            if (accessToken) {
                fetch('https://www.googleapis.com/oauth2/v3/userinfo', { headers: { Authorization: 'Bearer ' + accessToken } })
                    .then(r => r.ok ? r.json() : null)
                    .then(profile => {
                        if (!profile || !profile.email) return;
                        const users = JSON.parse(localStorage.getItem('to_studio_users') || '[]');
                        let account = users.find(u => u.email && u.email.toLowerCase() === profile.email.toLowerCase());
                        if (!account) {
                            const now = new Date();
                            const pad = n => String(n).padStart(2, '0');
                            const createdAt = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
                            account = {
                                id: 'MB-' + (100 + users.length + 1),
                                name: profile.name || profile.email.split('@')[0],
                                email: profile.email, phone: '', pass: 'GoogleOAuth2026',
                                avatar: profile.picture || '', provider: 'Google', status: 'Hoạt động', createdAt
                            };
                            users.push(account);
                            localStorage.setItem('to_studio_users', JSON.stringify(users));
                        }
                        setCurrentUser(account);
                        history.replaceState(null, '', window.location.pathname + window.location.search);
                        closeAuthModal(false);
                        window.showToast(`✓ Đăng nhập Google thành công · Xin chào ${account.name}!`);
                    }).catch(() => { });
            }
        }

        const configGoogleBtn = document.getElementById('config-google-oauth-btn');
        if (configGoogleBtn) {
            configGoogleBtn.addEventListener('click', () => {
                const current = localStorage.getItem('to_studio_google_client_id') || '';
                const next = window.prompt('Nhập Google OAuth Client ID (dạng xxxx.apps.googleusercontent.com):\nĐể trống nếu chỉ muốn chuyển thẳng sang trang đăng nhập Google.', current);
                if (next === null) return;
                const trimmed = next.trim();
                if (trimmed) {
                    localStorage.setItem('to_studio_google_client_id', trimmed);
                    window.showToast('✓ Đã lưu Google Client ID!');
                } else {
                    localStorage.removeItem('to_studio_google_client_id');
                    window.showToast('✓ Đã xóa Client ID · Sẽ chuyển trực tiếp sang trang chọn tài khoản Google');
                }
            });
        }

        bs.forEach((b, i) => {
            b.addEventListener('click', () => {
                if (st.classList.contains('is-pick')) return;
                const provider = b.getAttribute('data-n');
                const mid = (st.offsetHeight - b.offsetHeight) / 2;
                const top = b.offsetTop - st.offsetTop;

                st.classList.add('is-pick');
                bs.forEach((o, k) => {
                    o.style.setProperty('--y', (k === i ? mid - top : (mid - (o.offsetTop - st.offsetTop)) * 0.55) + 'px');
                    o.style.setProperty('--d', Math.abs(k - i));
                    o.classList.toggle('is-gone', k !== i);
                    if (k !== i) { o.tabIndex = -1; o.setAttribute('aria-hidden', 'true'); }
                });

                b.classList.add('is-pick', 'is-busy');
                b.setAttribute('aria-busy', 'true');
                live.textContent = provider + ': đang chuyển sang trang đăng nhập';

                if (provider === 'Google') {
                    setTimeout(() => { window.location.href = getGoogleSignInUrl(); }, rm ? 150 : 550);
                    return;
                }

                setTimeout(() => {
                    b.classList.remove('is-busy');
                    b.removeAttribute('aria-busy');
                    b.classList.add('is-ok');
                    live.textContent = provider + ': đã kết nối';

                    const socialEmail = `member.${provider.toLowerCase()}@tostudio.vn`;
                    const users = JSON.parse(localStorage.getItem('to_studio_users') || '[]');
                    let account = users.find(u => u.email && u.email.toLowerCase() === socialEmail);
                    if (!account) {
                        const now = new Date();
                        const pad = n => String(n).padStart(2, '0');
                        const createdAt = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`;
                        account = {
                            id: 'MB-' + (100 + users.length + 1), name: `Thành viên ${provider}`,
                            email: socialEmail, phone: '', pass: 'SocialAuth2026', provider: provider,
                            status: 'Hoạt động', createdAt
                        };
                        users.push(account);
                        localStorage.setItem('to_studio_users', JSON.stringify(users));
                    }
                    if (typeof window.resetFailedLoginAttempts === 'function') window.resetFailedLoginAttempts();
                    setCurrentUser(account);

                    setTimeout(() => {
                        closeAuthModal(false);
                        window.showToast(`✓ Đăng nhập qua ${provider} thành công · Xin chào ${account.name}!`);
                        resetButtons(i);
                    }, rm ? 300 : 750);
                }, rm ? 400 : 1100);
            });
        });
    })();

    if (syncChannel) {
        syncChannel.onmessage = e => {
            if (e.data && (e.data.type === 'auth_changed' || e.data.type === 'cart_updated')) {
                syncUserUI();
            }
        };
    }

    // Đồng bộ giữa các tab / trang khi quay lại tab
    window.addEventListener('storage', e => {
        if (e.key === 'to_studio_current_user' || e.key === 'to_studio_users' || (e.key && e.key.startsWith('to_studio_cart_'))) {
            syncUserUI();
        }
    });
    window.addEventListener('focus', syncUserUI);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) syncUserUI(); });

    fillSavedLoginIdentity();
    syncUserUI();
})();

/* Tự động tạo nút 3 gạch (Hamburger) cho giao diện mobile */
document.addEventListener("DOMContentLoaded", function () {
    const header = document.querySelector("header");
    if (!header || header.querySelector(".mobile-menu-toggle")) return;

    const container =
        header.querySelector(".wrap, .container, .navbar-inner") || header.firstElementChild || header;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mobile-menu-toggle";
    btn.setAttribute("aria-label", "Mở menu điều hướng");
    btn.setAttribute("aria-expanded", "false");
    btn.innerHTML = `
    <svg viewBox="0 0 24 24">
      <line x1="3" y1="6" x2="21" y2="6"></line>
      <line x1="3" y1="12" x2="21" y2="12"></line>
      <line x1="3" y1="18" x2="21" y2="18"></line>
    </svg>
  `;

    btn.addEventListener("click", function () {
        const isOpen = header.classList.toggle("mobile-nav-open");
        btn.setAttribute("aria-expanded", String(isOpen));
        btn.innerHTML = isOpen
            ? `<svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`
            : `<svg viewBox="0 0 24 24"><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>`;
    });

    container.appendChild(btn);
});