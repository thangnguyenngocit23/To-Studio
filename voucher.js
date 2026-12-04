/**
 * Tơ Studio - Shopee-Style Voucher Engine (voucher.js)
 * Tích hợp đầy đủ:
 * - Phân loại Voucher Shopee: Giảm giá Shop, Freeship, Hoàn Xu/Tích điểm, Flash Sale có thanh tiến độ & đếm ngược
 * - Kho lưu trữ đồng bộ cho cả trang chủ (Web_Test.html), trang Săn Voucher (voucher.html) và trang thanh toán (thanh-toan.html)
 * - Cơ chế chọn mã kiểu Shopee (Bottom/Center Modal chọn tối đa 1 Voucher giảm giá + 1 Mã Freeship, tự động gợi ý mã giảm sâu nhất)
 */
(function () {
    'use strict';

    // 1. KHO DỮ LIỆU VOUCHER CHUẨN SHOPEE (Công khai toàn bộ)
    const SHOPEE_VOUCHERS = [
        // --- NHÓM 1: MÃ FREESHIP (Có thể dùng song song với mã giảm giá đơn hàng) ---
        {
            code: 'FREESHIP_MAX',
            category: 'FREESHIP', // 'FREESHIP' | 'DISCOUNT' | 'FLASH' | 'MEMBER'
            badgeTitle: 'MIỄN PHÍ VẬN CHUYỂN',
            title: 'Freeship Tối Đa 30.000đ',
            desc: 'Miễn phí vận chuyển cho mọi đơn hàng từ 500.000đ',
            type: 'freeship',
            value: 30000,
            minOrder: 500000,
            quotaTotal: 500,
            quotaUsed: 412,
            expiry: '31/12/2026',
            tag: 'Toàn sàn'
        },
        {
            code: 'FREESHIP_0D',
            category: 'FREESHIP',
            badgeTitle: 'FREESHIP XTRA',
            title: 'Freeship 100% Đơn Từ 1.200.000đ',
            desc: 'Hỗ trợ phí giao hàng hỏa tốc & tiêu chuẩn toàn quốc',
            type: 'freeship',
            value: 50000,
            minOrder: 1200000,
            quotaTotal: 200,
            quotaUsed: 168,
            expiry: '31/12/2026',
            tag: 'Freeship Xtra'
        },

        // --- NHÓM 2: FLASH VOUCHER (Khung giờ vàng - Thanh tiến độ sắp hết) ---
        {
            code: 'FLASH_250K',
            category: 'FLASH',
            badgeTitle: 'FLASH SALE',
            title: 'Giảm 250.000đ Đơn Từ 1.500.000đ',
            desc: 'Số lượng có hạn! Áp dụng cho toàn bộ thiết kế lụa & tơ tằm',
            type: 'fixed',
            value: 250000,
            minOrder: 1500000,
            quotaTotal: 100,
            quotaUsed: 91, // 91% - Sắp hết
            expiry: '23:59 Hôm nay',
            tag: 'Số lượng có hạn'
        },
        {
            code: 'FLASH_20PT',
            category: 'FLASH',
            badgeTitle: 'GIỜ VÀNG',
            title: 'Giảm 20% Tối Đa 500.000đ',
            desc: 'Cho đơn hàng từ 2.000.000đ trong khung giờ Flash Sale',
            type: 'percent',
            value: 20,
            maxDiscount: 500000,
            minOrder: 2000000,
            quotaTotal: 80,
            quotaUsed: 74, // 92% - Sắp hết
            expiry: '23:59 Hôm nay',
            tag: 'Sắp hết lượt'
        },

        // --- NHÓM 3: MÃ GIẢM GIÁ SHOP (Đơn hàng) ---
        {
            code: 'TOSTUDIO_100K',
            category: 'DISCOUNT',
            badgeTitle: 'TƠ STUDIO',
            title: 'Giảm 100.000đ Đơn Từ 900.000đ',
            desc: 'Áp dụng cho toàn bộ sản phẩm nguyên giá tại Tơ Studio',
            type: 'fixed',
            value: 100000,
            minOrder: 900000,
            quotaTotal: 1000,
            quotaUsed: 640,
            expiry: '31/12/2026',
            tag: 'Tất cả sản phẩm'
        },
        {
            code: 'TOSTUDIO_15PT',
            category: 'DISCOUNT',
            badgeTitle: 'TƠ STUDIO',
            title: 'Giảm 15% Tối Đa 400.000đ',
            desc: 'Áp dụng cho đơn hàng từ 1.600.000đ trở lên',
            type: 'percent',
            value: 15,
            maxDiscount: 400000,
            minOrder: 1600000,
            quotaTotal: 600,
            quotaUsed: 430,
            expiry: '31/12/2026',
            tag: 'Ưu đãi hot'
        },
        {
            code: 'TOSTUDIO_450K',
            category: 'DISCOUNT',
            badgeTitle: 'VIP DEAL',
            title: 'Giảm 450.000đ Đơn Từ 3.000.000đ',
            desc: 'Đặc quyền mua sắm combo trang phục thiết kế cao cấp',
            type: 'fixed',
            value: 450000,
            minOrder: 3000000,
            quotaTotal: 300,
            quotaUsed: 185,
            expiry: '31/12/2026',
            tag: 'Đơn giá trị cao'
        },

        // --- NHÓM 4: KHÁCH HÀNG MỚI & THÀNH VIÊN ---
        {
            code: 'BANMOI_120K',
            category: 'MEMBER',
            badgeTitle: 'BẠN MỚI',
            title: 'Quà Chào Mừng · Giảm 120.000đ',
            desc: 'Dành cho khách hàng đặt đơn đầu tiên từ 800.000đ',
            type: 'fixed',
            value: 120000,
            minOrder: 800000,
            quotaTotal: 500,
            quotaUsed: 290,
            expiry: '31/12/2026',
            tag: 'Khách hàng mới'
        }
    ];

    const KEY_SAVED = 'to_studio_shopee_saved_vouchers';
    const KEY_SELECTED_DISCOUNT = 'to_studio_shopee_selected_discount';
    const KEY_SELECTED_SHIPPING = 'to_studio_shopee_selected_shipping';

    // 2. TIỆN ÍCH LƯU TRỮ & TÍNH TOÁN
    function formatVND(n) {
        return Number(n || 0).toLocaleString('vi-VN') + 'đ';
    }

    function getWalletStorageKey() {
        try {
            const u = JSON.parse(localStorage.getItem('to_studio_current_user') || 'null');
            if (!u) return KEY_SAVED;
            const uid = (u.id || u.email || u.phone || '').toLowerCase();
            return uid ? `to_studio_shopee_wallet_${uid}` : KEY_SAVED;
        } catch (e) {
            return KEY_SAVED;
        }
    }

    function getSavedCodes() {
        try {
            return JSON.parse(localStorage.getItem(getWalletStorageKey()) || '[]');
        } catch (e) {
            return [];
        }
    }

    function saveCode(code) {
        const key = getWalletStorageKey();
        const list = getSavedCodes();
        if (!list.includes(code)) {
            list.push(code);
            localStorage.setItem(key, JSON.stringify(list));
        }
    }

    function saveAllCodes() {
        const key = getWalletStorageKey();
        const all = SHOPEE_VOUCHERS.map(v => v.code);
        localStorage.setItem(key, JSON.stringify(all));
    }

    function calcDiscountAmount(voucher, subtotal, shippingFee = 30000) {
        if (!voucher || subtotal < voucher.minOrder) return 0;
        if (voucher.type === 'freeship') {
            return Math.min(voucher.value, shippingFee);
        }
        if (voucher.type === 'fixed') {
            return Math.min(voucher.value, subtotal);
        }
        if (voucher.type === 'percent') {
            const raw = Math.round((subtotal * voucher.value) / 100);
            return voucher.maxDiscount ? Math.min(raw, voucher.maxDiscount) : raw;
        }
        return 0;
    }

    function showShopeeToast(msg) {
        if (typeof window.showToast === 'function') {
            window.showToast(msg);
            return;
        }
        let el = document.getElementById('sp-toast');
        if (!el) {
            el = document.createElement('div');
            el.id = 'sp-toast';
            el.style.cssText = 'position:fixed;bottom:28px;left:50%;transform:translateX(-50%);background:rgba(15,23,42,0.94);color:#fff;padding:12px 22px;border-radius:8px;font-size:13.5px;font-weight:600;z-index:999999;box-shadow:0 12px 30px rgba(0,0,0,0.25);transition:opacity .2s;';
            document.body.appendChild(el);
        }
        el.textContent = msg;
        el.style.opacity = '1';
        clearTimeout(el._t);
        el._t = setTimeout(() => { el.style.opacity = '0'; }, 2500);
    }

    // 3. TỰ ĐỘNG BƠM CSS CHUẨN VÉ RĂNG CƯA SHOPEE (Đồng bộ Tơ Studio)
    function injectShopeeVoucherStyles() {
        if (document.getElementById('sp-voucher-styles')) return;
        const css = document.createElement('style');
        css.id = 'sp-voucher-styles';
        css.textContent = `
            /* Thẻ Voucher kiểu Shopee Ticket */
            .sp-ticket {
                display: flex;
                background: var(--surface, #FFFFFF);
                border: 1px solid var(--line, #E2E8F0);
                border-radius: 10px;
                overflow: hidden;
                position: relative;
                box-shadow: 0 2px 10px rgba(15, 23, 42, 0.04);
                transition: transform 0.16s ease, box-shadow 0.16s ease;
            }
            .sp-ticket:hover {
                transform: translateY(-2px);
                box-shadow: 0 8px 22px rgba(15, 23, 42, 0.08);
            }
            /* Cạnh răng cưa bên trái kiểu Shopee */
            .sp-ticket-left {
                width: 118px;
                flex-shrink: 0;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                text-align: center;
                padding: 14px 10px;
                color: #FFFFFF;
                position: relative;
                border-right: 1.5px dashed rgba(255,255,255,0.35);
            }
            .sp-ticket-left.is-discount { background: linear-gradient(135deg, #0F172A 0%, #1E293B 100%); }
            .sp-ticket-left.is-freeship { background: linear-gradient(135deg, #047857 0%, #059669 100%); }
            .sp-ticket-left.is-flash    { background: linear-gradient(135deg, #B45309 0%, #D97706 100%); }
            .sp-ticket-left.is-member   { background: linear-gradient(135deg, #1D4ED8 0%, #2563EB 100%); }

            /* Hai lỗ khuyết tròn trên dưới ranh giới vé */
            .sp-ticket::before, .sp-ticket::after {
                content: '';
                position: absolute;
                left: 111px;
                width: 14px;
                height: 14px;
                border-radius: 50%;
                background: var(--ground, #FFFFFF);
                border: 1px solid var(--line, #E2E8F0);
                z-index: 2;
            }
            .sp-ticket::before { top: -8px; }
            .sp-ticket::after  { bottom: -8px; }

            .sp-ticket-icon {
                font-size: 22px;
                margin-bottom: 4px;
            }
            .sp-ticket-badge {
                font-size: 10px;
                font-weight: 800;
                letter-spacing: 0.08em;
                text-transform: uppercase;
                line-height: 1.25;
            }
            .sp-ticket-body {
                flex: 1;
                padding: 12px 14px 12px 16px;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                gap: 8px;
                min-width: 0;
            }
            .sp-ticket-tag {
                display: inline-block;
                font-size: 10.5px;
                font-weight: 700;
                padding: 2px 7px;
                border-radius: 4px;
                border: 1px solid #D97706;
                color: #D97706;
                margin-bottom: 4px;
            }
            .sp-ticket.type-freeship .sp-ticket-tag {
                border-color: #059669;
                color: #059669;
            }
            .sp-ticket-title {
                font-size: 15px;
                font-weight: 700;
                color: var(--ink, #0F172A);
                line-height: 1.3;
            }
            .sp-ticket-desc {
                font-size: 12.5px;
                color: var(--ink-soft, #475569);
                margin-top: 2px;
            }
            /* Thanh tiến độ % đã dùng kiểu Shopee */
            .sp-progress-wrap {
                margin-top: 4px;
            }
            .sp-progress-bar {
                height: 5px;
                background: #E2E8F0;
                border-radius: 99px;
                overflow: hidden;
            }
            .sp-progress-fill {
                height: 100%;
                background: linear-gradient(90deg, #F59E0B, #EA580C);
                border-radius: 99px;
            }
            .sp-progress-text {
                display: flex;
                justify-content: space-between;
                font-size: 11px;
                color: #EA580C;
                font-weight: 600;
                margin-top: 3px;
            }
            .sp-ticket-footer {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                padding-top: 6px;
                border-top: 1px dashed var(--line, #E2E8F0);
            }
            .sp-ticket-exp {
                font-size: 11.5px;
                color: var(--ink-soft, #64748B);
            }
            .sp-btn-save {
                padding: 6px 14px;
                border-radius: 6px;
                font: inherit;
                font-size: 12.5px;
                font-weight: 700;
                cursor: pointer;
                border: 1.5px solid #D97706;
                background: #D97706;
                color: #FFFFFF;
                white-space: nowrap;
                transition: all 0.15s;
            }
            .sp-btn-save.saved {
                background: transparent;
                color: #D97706;
            }
            .sp-ticket.type-freeship .sp-btn-save {
                border-color: #059669;
                background: #059669;
            }
            .sp-ticket.type-freeship .sp-btn-save.saved {
                background: transparent;
                color: #059669;
            }

            /* Khu vực Voucher trên Trang chủ */
            .sp-home-strip {
                padding: 48px 24px;
                background: var(--band, #F8FAFC);
                border-top: 1px solid var(--line, #E2E8F0);
                border-bottom: 1px solid var(--line, #E2E8F0);
            }
            .sp-home-inner {
                max-width: 1200px;
                margin: 0 auto;
            }
            .sp-home-header {
                display: flex;
                flex-wrap: wrap;
                justify-content: space-between;
                align-items: center;
                gap: 12px;
                margin-bottom: 24px;
            }
            .sp-home-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(330px, 1fr));
                gap: 16px;
            }

            /* Thanh chọn Tơ Studio Voucher tại trang Thanh toán (Giống hệt Shopee Checkout) */
            .sp-checkout-bar {
                border: 1.5px solid var(--line, #E2E8F0);
                background: var(--band, #F8FAFC);
                border-radius: 10px;
                padding: 12px 14px;
                margin: 12px 0;
                cursor: pointer;
                transition: border-color 0.15s;
            }
            .sp-checkout-bar:hover {
                border-color: #D97706;
            }
            .sp-checkout-bar-top {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 8px;
                font-size: 13.5px;
                font-weight: 700;
            }
            .sp-applied-chips {
                display: flex;
                flex-wrap: wrap;
                gap: 6px;
                margin-top: 8px;
            }
            .sp-chip {
                font-size: 11.5px;
                font-weight: 700;
                padding: 3px 8px;
                border-radius: 4px;
                background: #FEF3C7;
                color: #B45309;
                border: 1px solid #F59E0B;
            }
            .sp-chip.freeship {
                background: #D1FAE5;
                color: #047857;
                border-color: #10B981;
            }

            /* Modal chọn Voucher kiểu Shopee */
            .sp-modal-backdrop {
                position: fixed;
                inset: 0;
                background: rgba(15, 23, 42, 0.55);
                z-index: 99990;
                display: none;
                align-items: center;
                justify-content: center;
                padding: 16px;
            }
            .sp-modal-backdrop.open {
                display: flex;
            }
            .sp-modal {
                background: var(--ground, #FFFFFF);
                color: var(--ink, #0F172A);
                width: 100%;
                max-width: 540px;
                max-height: 86vh;
                border-radius: 14px;
                display: flex;
                flex-direction: column;
                overflow: hidden;
                box-shadow: 0 24px 60px rgba(0,0,0,0.25);
            }
            .sp-modal-head {
                padding: 16px 20px;
                border-bottom: 1px solid var(--line, #E2E8F0);
                display: flex;
                align-items: center;
                justify-content: space-between;
            }
            .sp-modal-input-row {
                padding: 12px 20px;
                background: var(--band, #F8FAFC);
                border-bottom: 1px solid var(--line, #E2E8F0);
                display: flex;
                gap: 8px;
            }
            .sp-modal-body {
                padding: 16px 20px;
                overflow-y: auto;
                display: flex;
                flex-direction: column;
                gap: 18px;
            }
            .sp-modal-group-title {
                font-size: 13px;
                font-weight: 800;
                text-transform: uppercase;
                letter-spacing: 0.05em;
                color: var(--ink-soft, #475569);
                margin-bottom: 10px;
            }
            .sp-modal-item {
                display: flex;
                align-items: center;
                gap: 10px;
                padding: 10px;
                border: 1.5px solid var(--line, #E2E8F0);
                border-radius: 10px;
                margin-bottom: 10px;
                cursor: pointer;
            }
            .sp-modal-item.selected {
                border-color: #D97706;
                background: rgba(251, 191, 36, 0.08);
            }
            .sp-modal-item.disabled {
                opacity: 0.5;
                cursor: not-allowed;
            }
            .sp-modal-foot {
                padding: 14px 20px;
                border-top: 1px solid var(--line, #E2E8F0);
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 12px;
                background: var(--surface, #FFFFFF);
            }
        `;
        document.head.appendChild(css);
    }

    // 4. HÀM RENDER THẺ VÉ SHOPEE DÙNG CHUNG
    function createTicketHTML(v, savedCodes, options = {}) {
        const isSaved = savedCodes.includes(v.code);
        const pct = Math.min(99, Math.round((v.quotaUsed / v.quotaTotal) * 100));
        const leftClass = v.type === 'freeship' ? 'is-freeship' : (v.category === 'FLASH' ? 'is-flash' : (v.category === 'MEMBER' ? 'is-member' : 'is-discount'));
        const icon = v.type === 'freeship' ? '🚚' : (v.category === 'FLASH' ? '⚡' : '🎟');

        return `
        <div class="sp-ticket ${v.type === 'freeship' ? 'type-freeship' : ''}">
            <div class="sp-ticket-left ${leftClass}">
                <div class="sp-ticket-icon">${icon}</div>
                <div class="sp-ticket-badge">${v.badgeTitle}</div>
            </div>
            <div class="sp-ticket-body">
                <div>
                    <span class="sp-ticket-tag">${v.tag}</span>
                    <div class="sp-ticket-title">${v.title}</div>
                    <div class="sp-ticket-desc">${v.desc}</div>
                    <div class="sp-progress-wrap">
                        <div class="sp-progress-bar">
                            <div class="sp-progress-fill" style="width:${pct}%"></div>
                        </div>
                        <div class="sp-progress-text">
                            <span>Đã dùng ${pct}%</span>
                            <span>Mã: ${v.code}</span>
                        </div>
                    </div>
                </div>
                <div class="sp-ticket-footer">
                    <span class="sp-ticket-exp">HSD: ${v.expiry}</span>
                    <div style="display:flex; gap:6px;">
                        <button type="button" class="sp-btn-save ${isSaved ? 'saved' : ''}" data-sp-save="${v.code}">
                            ${isSaved ? 'Đã lưu' : 'Lưu'}
                        </button>
                        ${options.showUseBtn ? `<button type="button" class="sp-btn-save" style="background:#0F172A;border-color:#0F172A;color:#fff;" data-sp-use="${v.code}">Dùng ngay</button>` : ''}
                    </div>
                </div>
            </div>
        </div>`;
    }

    // 5. TỰ ĐỘNG HIỂN THỊ DẢI SĂN VOUCHER TRÊN TRANG CHỦ (Web_Test.html)
    function mountHomeVoucherStrip() {
        const collectionEl = document.getElementById('collection');
        // Chỉ chạy trên trang chủ (nơi có #collection và không phải trang voucher.html)
        if (!collectionEl || document.getElementById('voucher-hub-grid')) return;

        const strip = document.createElement('section');
        strip.className = 'sp-home-strip';
        strip.id = 'uu-dai-shopee';
        strip.innerHTML = `
            <div class="sp-home-inner">
                <div class="sp-home-header">
                    <div>
                        <p style="font-size:12px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#D97706;margin-bottom:4px;">
                            ⚡ Siêu Hội Voucher · Tơ Studio
                        </p>
                        <h2 style="font-family:var(--display,serif);font-size:clamp(26px,3.5vw,36px);font-weight:700;margin:0;">
                            Săn Mã Giảm Giá &amp; Freeship
                        </h2>
                    </div>
                    <div style="display:flex;gap:10px;align-items:center;">
                        <button type="button" id="sp-home-save-all" class="sp-btn-save" style="padding:9px 16px;">+ Lưu tất cả</button>
                        <a href="voucher.html" style="font-size:13.5px;font-weight:700;color:#D97706;">Xem tất cả kho mã (${SHOPEE_VOUCHERS.length}) →</a>
                    </div>
                </div>
                <div class="sp-home-grid" id="sp-home-grid"></div>
            </div>
        `;
        collectionEl.parentNode.insertBefore(strip, collectionEl);

        const homeGrid = document.getElementById('sp-home-grid');
        // Hiển thị 4 mã tiêu biểu nhất trên trang chủ (1 Freeship, 2 Flash, 1 Giảm sâu)
        const featured = [
            SHOPEE_VOUCHERS[0],
            SHOPEE_VOUCHERS[2],
            SHOPEE_VOUCHERS[3],
            SHOPEE_VOUCHERS[5]
        ];

        function renderHomeGrid() {
            const saved = getSavedCodes();
            homeGrid.innerHTML = featured.map(v => createTicketHTML(v, saved, { showUseBtn: false })).join('');
        }

        homeGrid.addEventListener('click', e => {
            const btn = e.target.closest('[data-sp-save]');
            if (!btn) return;
            const code = btn.dataset.spSave;
            saveCode(code);
            autoSelectBestForCode(code);
            renderHomeGrid();
            showShopeeToast(`✓ Đã lưu mã ${code} vào Ví Voucher!`);
        });

        document.getElementById('sp-home-save-all')?.addEventListener('click', () => {
            saveAllCodes();
            renderHomeGrid();
            showShopeeToast('🎉 Đã lưu toàn bộ mã Freeship & Giảm giá vào ví!');
        });

        renderHomeGrid();
    }

    function autoSelectBestForCode(code) {
        const v = SHOPEE_VOUCHERS.find(item => item.code === code);
        if (!v) return;
        if (v.type === 'freeship') {
            localStorage.setItem(KEY_SELECTED_SHIPPING, v.code);
        } else {
            localStorage.setItem(KEY_SELECTED_DISCOUNT, v.code);
        }
    }

    // 6. TÍCH HỢP CHỌN VOUCHER KIỂU SHOPEE TRÊN TRANG THANH TOÁN (thanh-toan.html)
    function mountShopeeCheckout() {
        const subtotalEl = document.getElementById('summary-subtotal');
        const shippingEl = document.getElementById('summary-shipping');
        const totalEl = document.getElementById('summary-total');
        if (!subtotalEl || !totalEl) return;

        function parseVND(txt) {
            return Number(String(txt || '0').replace(/[^0-9]/g, '')) || 0;
        }

        const baseShipping = shippingEl ? parseVND(shippingEl.textContent) : 30000;

        // Tự động chọn combo 1 Freeship + 1 Giảm giá tốt nhất nếu khách chưa chọn
        function autoPickBestCombo(subtotal) {
            let bestShip = null;
            let bestShipSave = 0;
            let bestDisc = null;
            let bestDiscSave = 0;

            SHOPEE_VOUCHERS.forEach(v => {
                const save = calcDiscountAmount(v, subtotal, baseShipping);
                if (v.type === 'freeship' && save > bestShipSave) {
                    bestShipSave = save;
                    bestShip = v.code;
                }
                if (v.type !== 'freeship' && save > bestDiscSave) {
                    bestDiscSave = save;
                    bestDisc = v.code;
                }
            });

            if (bestShip && !localStorage.getItem(KEY_SELECTED_SHIPPING)) {
                localStorage.setItem(KEY_SELECTED_SHIPPING, bestShip);
            }
            if (bestDisc && !localStorage.getItem(KEY_SELECTED_DISCOUNT)) {
                localStorage.setItem(KEY_SELECTED_DISCOUNT, bestDisc);
            }
        }

        // Chèn thanh Tơ Studio Voucher ngay trên dòng Tạm tính
        const subtotalRow = subtotalEl.closest('.summary-line') || subtotalEl.parentElement;
        const bar = document.createElement('div');
        bar.className = 'sp-checkout-bar';
        bar.id = 'sp-checkout-bar';
        bar.innerHTML = `
            <div class="sp-checkout-bar-top">
                <span style="display:flex;align-items:center;gap:6px;">
                    <span style="font-size:18px;">🎟</span> Tơ Studio Voucher
                </span>
                <span id="sp-bar-action-text" style="color:#D97706;font-size:13px;">Chọn hoặc nhập mã ›</span>
            </div>
            <div class="sp-applied-chips" id="sp-applied-chips"></div>
        `;
        subtotalRow.parentNode.insertBefore(bar, subtotalRow);

        // Chèn 2 dòng giảm giá chi tiết (Giảm giá đơn hàng + Giảm phí vận chuyển) trên Tổng thanh toán
        const totalRow = totalEl.closest('.summary-total') || totalEl.parentElement;
        const breakdownEl = document.createElement('div');
        breakdownEl.id = 'sp-discount-breakdown';
        breakdownEl.innerHTML = `
            <div class="summary-line" id="sp-row-disc" style="display:none;color:#D97706;font-weight:600;">
                <span id="sp-label-disc">Voucher giảm giá</span>
                <span id="sp-val-disc">-0đ</span>
            </div>
            <div class="summary-line" id="sp-row-ship" style="display:none;color:#059669;font-weight:600;">
                <span id="sp-label-ship">Ưu đãi phí vận chuyển</span>
                <span id="sp-val-ship">-0đ</span>
            </div>
        `;
        totalRow.parentNode.insertBefore(breakdownEl, totalRow);

        // Tạo Modal chọn 2 loại mã song song kiểu Shopee
        const modalBackdrop = document.createElement('div');
        modalBackdrop.className = 'sp-modal-backdrop';
        modalBackdrop.id = 'sp-modal-backdrop';
        modalBackdrop.innerHTML = `
            <div class="sp-modal" role="dialog" aria-modal="true" aria-label="Chọn Tơ Studio Voucher">
                <div class="sp-modal-head">
                    <strong style="font-size:16px;">Chọn Tơ Studio Voucher</strong>
                    <button type="button" id="sp-modal-close" style="background:none;border:none;font-size:20px;cursor:pointer;color:inherit;">✕</button>
                </div>
                <div class="sp-modal-input-row">
                    <input type="text" id="sp-modal-code-input" placeholder="Nhập mã Tơ Studio Voucher"
                        style="flex:1;padding:9px 12px;border:1px solid var(--line,#CBD5E1);border-radius:6px;text-transform:uppercase;font:inherit;font-size:13.5px;" />
                    <button type="button" id="sp-modal-code-apply" class="sp-btn-save" style="padding:0 18px;">Áp dụng</button>
                </div>
                <div class="sp-modal-body" id="sp-modal-body"></div>
                <div class="sp-modal-foot">
                    <div style="font-size:12.5px;">
                        <div style="color:var(--ink-soft);">Đã chọn <b id="sp-modal-count">0</b> Voucher</div>
                        <div style="color:#059669;font-weight:700;" id="sp-modal-saving-preview">Tiết kiệm: 0đ</div>
                    </div>
                    <button type="button" id="sp-modal-confirm" class="sp-btn-save" style="padding:10px 26px;font-size:14px;">ĐỒNG Ý</button>
                </div>
            </div>
        `;
        document.body.appendChild(modalBackdrop);

        let selectedDiscCode = localStorage.getItem(KEY_SELECTED_DISCOUNT) || '';
        let selectedShipCode = localStorage.getItem(KEY_SELECTED_SHIPPING) || '';

        const initSubtotal = parseVND(subtotalEl.textContent);
        if (!selectedDiscCode && !selectedShipCode && initSubtotal > 0) {
            autoPickBestCombo(initSubtotal);
            selectedDiscCode = localStorage.getItem(KEY_SELECTED_DISCOUNT) || '';
            selectedShipCode = localStorage.getItem(KEY_SELECTED_SHIPPING) || '';
        }

        function updateCheckoutSummary() {
            const subtotal = parseVND(subtotalEl.textContent);
            const shipVoucher = SHOPEE_VOUCHERS.find(v => v.code === selectedShipCode);
            const discVoucher = SHOPEE_VOUCHERS.find(v => v.code === selectedDiscCode);

            const shipDiscount = calcDiscountAmount(shipVoucher, subtotal, baseShipping);
            const orderDiscount = calcDiscountAmount(discVoucher, subtotal, baseShipping);

            // Nếu mã hết đủ điều kiện (do đổi giỏ hàng), tự động gỡ
            if (shipVoucher && shipDiscount === 0) selectedShipCode = '';
            if (discVoucher && orderDiscount === 0) selectedDiscCode = '';

            const finalTotal = Math.max(0, subtotal - orderDiscount + (baseShipping - shipDiscount));

            // Cập nhật hiển thị dòng giảm giá
            const rowDisc = document.getElementById('sp-row-disc');
            if (orderDiscount > 0) {
                rowDisc.style.display = 'flex';
                document.getElementById('sp-label-disc').textContent = `Voucher Shop (${selectedDiscCode})`;
                document.getElementById('sp-val-disc').textContent = `-${formatVND(orderDiscount)}`;
            } else {
                rowDisc.style.display = 'none';
            }

            const rowShip = document.getElementById('sp-row-ship');
            if (shipDiscount > 0) {
                rowShip.style.display = 'flex';
                document.getElementById('sp-label-ship').textContent = `Freeship (${selectedShipCode})`;
                document.getElementById('sp-val-ship').textContent = `-${formatVND(shipDiscount)}`;
            } else {
                rowShip.style.display = 'none';
            }

            // Cập nhật chip trên thanh Tơ Studio Voucher
            const chipsEl = document.getElementById('sp-applied-chips');
            const chips = [];
            if (shipDiscount > 0) chips.push(`<span class="sp-chip freeship">🚚 Giảm ${formatVND(shipDiscount)} phí ship</span>`);
            if (orderDiscount > 0) chips.push(`<span class="sp-chip">🎟 Giảm ${formatVND(orderDiscount)} đơn hàng</span>`);
            chipsEl.innerHTML = chips.length
                ? chips.join('')
                : `<span style="font-size:12px;color:var(--ink-soft);">Có ${SHOPEE_VOUCHERS.length} mã ưu đãi sẵn sàng áp dụng</span>`;

            totalEl.textContent = formatVND(finalTotal);

            // Lưu state để form thanh toán đọc được khi submit
            window.ToStudioAppliedVoucher = {
                discountCode: selectedDiscCode || null,
                shippingCode: selectedShipCode || null,
                orderDiscount,
                shipDiscount,
                totalDiscount: orderDiscount + shipDiscount,
                finalTotal
            };
        }

        function renderModalBody() {
            const subtotal = parseVND(subtotalEl.textContent);
            const shipList = SHOPEE_VOUCHERS.filter(v => v.type === 'freeship');
            const discList = SHOPEE_VOUCHERS.filter(v => v.type !== 'freeship');

            function renderGroup(title, subtitle, items, activeCode, groupType) {
                return `
                <div>
                    <div class="sp-modal-group-title">${title} <span style="font-weight:500;text-transform:none;">(${subtitle})</span></div>
                    ${items.map(v => {
                    const eligible = subtotal >= v.minOrder;
                    const isChecked = activeCode === v.code && eligible;
                    const lack = v.minOrder - subtotal;
                    return `
                        <div class="sp-modal-item ${isChecked ? 'selected' : ''} ${!eligible ? 'disabled' : ''}"
                             data-pick-group="${groupType}" data-pick-code="${v.code}" data-eligible="${eligible ? '1' : '0'}">
                            <div style="width:76px;padding:8px 4px;border-radius:6px;text-align:center;color:#fff;font-size:11px;font-weight:800;flex-shrink:0;background:${groupType === 'ship' ? '#059669' : '#0F172A'};">
                                ${v.badgeTitle}
                            </div>
                            <div style="flex:1;min-width:0;">
                                <div style="font-size:13.5px;font-weight:700;">${v.title}</div>
                                <div style="font-size:12px;color:var(--ink-soft);">${v.desc}</div>
                                ${!eligible ? `<div style="font-size:11.5px;color:#E11D48;font-weight:600;margin-top:2px;">Mua thêm ${formatVND(lack)} để sử dụng</div>` : `<div style="font-size:11px;color:#059669;font-weight:600;margin-top:2px;">✓ Đủ điều kiện áp dụng</div>`}
                            </div>
                            <input type="radio" ${isChecked ? 'checked' : ''} ${!eligible ? 'disabled' : ''} style="width:18px;height:18px;accent-color:#D97706;" />
                        </div>`;
                }).join('')}
                </div>`;
            }

            document.getElementById('sp-modal-body').innerHTML =
                renderGroup('Mã Miễn Phí Vận Chuyển', 'Có thể chọn 1 Voucher', shipList, selectedShipCode, 'ship') +
                renderGroup('Mã Giảm Giá & Hoàn Tiền', 'Có thể chọn 1 Voucher', discList, selectedDiscCode, 'disc');

            // Cập nhật preview tiết kiệm dưới chân modal
            const sV = SHOPEE_VOUCHERS.find(v => v.code === selectedShipCode);
            const dV = SHOPEE_VOUCHERS.find(v => v.code === selectedDiscCode);
            const totalSave = calcDiscountAmount(sV, subtotal, baseShipping) + calcDiscountAmount(dV, subtotal, baseShipping);
            const count = (calcDiscountAmount(sV, subtotal, baseShipping) > 0 ? 1 : 0) + (calcDiscountAmount(dV, subtotal, baseShipping) > 0 ? 1 : 0);
            document.getElementById('sp-modal-count').textContent = count;
            document.getElementById('sp-modal-saving-preview').textContent = `Tiết kiệm: ${formatVND(totalSave)}`;
        }

        // Mở/Đóng modal
        bar.addEventListener('click', () => {
            renderModalBody();
            modalBackdrop.classList.add('open');
        });
        document.getElementById('sp-modal-close').addEventListener('click', () => modalBackdrop.classList.remove('open'));
        modalBackdrop.addEventListener('click', e => {
            if (e.target === modalBackdrop) modalBackdrop.classList.remove('open');
        });

        // Chọn/Bỏ chọn voucher trong modal kiểu Shopee
        document.getElementById('sp-modal-body').addEventListener('click', e => {
            const row = e.target.closest('[data-pick-code]');
            if (!row || row.dataset.eligible !== '1') return;
            const code = row.dataset.pickCode;
            const group = row.dataset.pickGroup;

            if (group === 'ship') {
                selectedShipCode = (selectedShipCode === code) ? '' : code;
            } else {
                selectedDiscCode = (selectedDiscCode === code) ? '' : code;
            }
            renderModalBody();
        });

        // Nhập tay mã trong modal
        document.getElementById('sp-modal-code-apply').addEventListener('click', () => {
            const raw = (document.getElementById('sp-modal-code-input').value || '').trim().toUpperCase();
            const found = SHOPEE_VOUCHERS.find(v => v.code === raw);
            const subtotal = parseVND(subtotalEl.textContent);
            if (!found) {
                showShopeeToast('Mã voucher không tồn tại!');
                return;
            }
            if (subtotal < found.minOrder) {
                showShopeeToast(`Đơn tối thiểu ${formatVND(found.minOrder)} để dùng mã này.`);
                return;
            }
            if (found.type === 'freeship') selectedShipCode = found.code;
            else selectedDiscCode = found.code;
            saveCode(found.code);
            renderModalBody();
            showShopeeToast(`✓ Đã chọn mã ${found.code}`);
        });

        // Bấm ĐỒNG Ý áp dụng
        document.getElementById('sp-modal-confirm').addEventListener('click', () => {
            localStorage.setItem(KEY_SELECTED_SHIPPING, selectedShipCode);
            localStorage.setItem(KEY_SELECTED_DISCOUNT, selectedDiscCode);
            updateCheckoutSummary();
            modalBackdrop.classList.remove('open');
        });

        updateCheckoutSummary();

        // Theo dõi nếu subtotal thay đổi
        const obs = new MutationObserver(() => updateCheckoutSummary());
        obs.observe(subtotalEl, { childList: true, characterData: true, subtree: true });
    }

    // 7. KHỞI CHẠY & XUẤT API RA WINDOW
    function init() {
        injectShopeeVoucherStyles();
        mountHomeVoucherStrip();
        mountShopeeCheckout();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    window.ToStudioVoucher = {
        list: SHOPEE_VOUCHERS,
        getSavedCodes,
        saveCode,
        saveAllCodes,
        calcDiscountAmount,
        createTicketHTML
    };
})();