document.addEventListener('DOMContentLoaded', () => {
    const drawer = document.getElementById('cart-drawer');
    const backdrop = document.getElementById('cart-backdrop');
    const itemsBox = document.getElementById('cart-items');
    const subtotalEl = document.getElementById('cart-subtotal');
    const countBadge = document.getElementById('cart-count');
    const checkoutBtn = document.getElementById('checkout-btn');

    const getCartKey = () => {
        if (typeof getUserCartKey === 'function') return getUserCartKey();
        const user = JSON.parse(localStorage.getItem('to_studio_current_user') || 'null');
        return user?.email ? `to_studio_cart_${user.email}` : 'to_studio_cart_guest';
    };

    const loadCart = () => JSON.parse(localStorage.getItem(getCartKey()) || '{}');
    const saveCart = (cart) => localStorage.setItem(getCartKey(), JSON.stringify(cart));
    const getProducts = () => JSON.parse(localStorage.getItem('to_studio_products') || '[]');
    const formatVND = (n) => Number(n || 0).toLocaleString('vi-VN') + 'đ';

    function renderCart() {
        const cart = loadCart();
        const products = getProducts();
        const entries = Object.entries(cart).filter(([, qty]) => qty > 0);
        const totalQty = entries.reduce((sum, [, qty]) => sum + qty, 0);

        if (countBadge) countBadge.textContent = totalQty;
        if (!itemsBox) return;

        if (!entries.length) {
            itemsBox.innerHTML = '<p style="text-align:center;color:#777;padding:32px 0;">Giỏ hàng của bạn đang trống.</p>';
            if (subtotalEl) subtotalEl.textContent = '0đ';
            return;
        }

        let subtotal = 0;
        itemsBox.innerHTML = entries.map(([key, qty]) => {
            const [id, size = 'M'] = key.split('::');
            const p = products.find(item => item.id === id);
            if (!p) return '';
            const price = Number(p.priceNum) || 0;
            subtotal += price * qty;

            return `
                <div class="cart-item" style="display:flex;gap:12px;align-items:center;padding:12px 0;border-bottom:1px solid #eee;">
                    <img src="${p.image || ''}" alt="${p.name}" style="width:60px;height:75px;object-fit:cover;border-radius:4px;">
                    <div style="flex:1;">
                        <div style="font-weight:600;font-size:14px;">${p.name}</div>
                        <div style="font-size:12px;color:#666;">Size: ${size} · ${formatVND(price)}</div>
                        <div style="display:flex;align-items:center;gap:8px;margin-top:6px;">
                            <button type="button" data-action="dec" data-key="${key}" style="width:24px;height:24px;">-</button>
                            <span>${qty}</span>
                            <button type="button" data-action="inc" data-key="${key}" style="width:24px;height:24px;">+</button>
                            <button type="button" data-action="del" data-key="${key}" style="margin-left:auto;color:#c00;font-size:12px;background:none;border:none;cursor:pointer;">Xóa</button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        if (subtotalEl) subtotalEl.textContent = formatVND(subtotal);
    }

    // Tăng / giảm / xóa item ngay trên 3 trang tĩnh
    itemsBox?.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;
        const { action, key } = btn.dataset;
        const cart = loadCart();

        if (action === 'inc') cart[key] = (cart[key] || 0) + 1;
        if (action === 'dec') {
            cart[key] = (cart[key] || 0) - 1;
            if (cart[key] <= 0) delete cart[key];
        }
        if (action === 'del') delete cart[key];

        saveCart(cart);
        renderCart();
    });

    // Mở / đóng Drawer giỏ hàng
    document.getElementById('open-cart')?.addEventListener('click', (e) => {
        e.preventDefault();
        renderCart();
        drawer?.classList.add('open');
        backdrop?.classList.add('open');
    });

    const closeCart = () => {
        drawer?.classList.remove('open');
        backdrop?.classList.remove('open');
    };
    document.getElementById('close-cart')?.addEventListener('click', closeCart);
    backdrop?.addEventListener('click', closeCart);

    // Chuyển sang thanh-toan.html giống hệt Web_Test_5.html
    checkoutBtn?.addEventListener('click', (e) => {
        e.preventDefault();
        if (typeof requireRegisteredMember === 'function' && !requireRegisteredMember()) return;

        const cart = loadCart();
        const products = getProducts();
        const items = Object.entries(cart)
            .filter(([, qty]) => qty > 0)
            .map(([key, qty]) => {
                const [id, size = 'M'] = key.split('::');
                const p = products.find(item => item.id === id);
                if (!p) return null;
                return {
                    id: p.id,
                    name: p.name,
                    size,
                    qty,
                    price: Number(p.priceNum) || 0
                };
            })
            .filter(Boolean);

        if (!items.length) {
            alert('Giỏ hàng đang trống!');
            return;
        }

        const user = (typeof getCurrentUser === 'function' ? getCurrentUser() : JSON.parse(localStorage.getItem('to_studio_current_user') || 'null')) || {};
        const pendingOrder = {
            items,
            cartStorageKey: getCartKey(),
            customer: {
                name: (document.getElementById('cust-name')?.value || user.name || '').trim(),
                phone: (document.getElementById('cust-phone')?.value || user.phone || '').trim(),
                email: (document.getElementById('cust-email')?.value || user.email || '').trim(),
                address: (document.getElementById('cust-address')?.value || user.address || '').trim()
            }
        };

        localStorage.setItem('to_studio_pending_order', JSON.stringify(pendingOrder));
        window.location.href = 'thanh-toan.html';
    });

    renderCart();
});
(function () {
    const prefetched = new Set();

    // 1. Tải trước trang ngầm khi rê chuột vào link (Hover Prefetch)
    document.addEventListener('pointerenter', (e) => {
        const link = e.target.closest('a[href]');
        if (!link) return;
        const url = new URL(link.href, window.location.origin);
        if (url.origin !== window.location.origin || url.pathname === window.location.pathname) return;
        if (prefetched.has(url.href)) return;

        prefetched.add(url.href);
        const hint = document.createElement('link');
        hint.rel = 'prefetch';
        hint.href = url.href;
        document.head.appendChild(hint);
    }, true);

    // 2. Chuyển trang mượt mà cho toàn bộ link nội bộ & Mega Menu
    document.addEventListener('click', (e) => {
        const link = e.target.closest('a[href]');
        if (!link) return;
        if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || link.target === '_blank') return;

        const rawHref = link.getAttribute('href') || '';
        if (rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:')) return;

        const targetUrl = new URL(link.href, window.location.origin);
        if (targetUrl.origin !== window.location.origin) return;

        // Thu gọn Mega Menu ngay lập tức nếu bấm từ menu
        const megaWrapper = link.closest('.nav-item-has-mega');
        if (megaWrapper) {
            link.blur();
            megaWrapper.classList.add('is-dismissed');
            setTimeout(() => megaWrapper.classList.remove('is-dismissed'), 400);
        }

        // Nhận diện cùng một trang (kể cả khi tên file có đuôi _2, _6)
        const cleanName = (p) => p.split('/').pop().replace(/_\d+(?=\.html$)/i, '');
        const isSamePage = cleanName(targetUrl.pathname) === cleanName(window.location.pathname);

        if (isSamePage) {
            if (targetUrl.hash) {
                e.preventDefault();
                history.pushState(null, '', targetUrl.hash);
                window.dispatchEvent(new HashChangeEvent('hashchange'));
            }
            return;
        }

        // Chuyển sang file HTML khác: làm mờ nhẹ rồi điều hướng
        e.preventDefault();
        document.body.classList.add('is-leaving');
        setTimeout(() => {
            window.location.href = targetUrl.href;
        }, 170);
    });

    // 3. Khôi phục hiển thị khi người dùng bấm nút Back của trình duyệt
    window.addEventListener('pageshow', () => {
        document.body.classList.remove('is-leaving');
    });
})();
document.addEventListener("click", function (e) {
    const btn = e.target.closest(".mega-mobile-btn");
    if (!btn) return;

    e.preventDefault();
    e.stopPropagation();

    const parent = btn.closest(".nav-item-has-mega");
    if (parent) {
        parent.classList.remove("is-dismissed");
        parent.classList.toggle("is-mobile-open");
    }
});
(function () {
    function getCartItemCount() {
        if (typeof window.getCartCount === 'function') {
            return Number(window.getCartCount()) || 0;
        }

        const keys = ['cart', 'toStudioCart', 'cartItems', 'shoppingCart'];
        for (const key of keys) {
            try {
                const raw = localStorage.getItem(key);
                if (!raw) continue;
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) {
                    return parsed.reduce((sum, item) => sum + (Number(item.qty || item.quantity || 1) || 0), 0);
                }
                if (parsed && Array.isArray(parsed.items)) {
                    return parsed.items.reduce((sum, item) => sum + (Number(item.qty || item.quantity || 1) || 0), 0);
                }
            } catch (_) {
                // Bỏ qua nếu key không phải JSON hợp lệ
            }
        }

        const domCount = document.querySelector('.cart-count, #cart-count, .cart-btn .count');
        if (domCount) {
            const n = parseInt(domCount.textContent.replace(/\D+/g, ''), 10);
            if (!Number.isNaN(n)) return n;
        }
        return 0;
    }

    function syncMegaCartBadges() {
        const count = getCartItemCount();
        const label = `${count} món`;
        document.querySelectorAll('[data-mega-cart-badge]').forEach((badge) => {
            badge.textContent = label;
        });
    }

    function triggerOpenCartDrawer() {
        document.querySelectorAll('.nav-item-has-mega').forEach((item) => {
            item.classList.add('is-dismissed');
            setTimeout(() => item.classList.remove('is-dismissed'), 250);
        });
        document.querySelector('header')?.classList.remove('mobile-nav-open');
        document.getElementById('mobile-drawer-overlay')?.classList.remove('is-open');

        if (typeof window.renderDrawer === 'function') {
            window.renderDrawer();
        }
        if (typeof window.openDrawer === 'function') {
            window.openDrawer();
            return;
        }

        const headerCartBtn = document.querySelector('.cart-btn:not(.mega-cart-trigger)');
        if (headerCartBtn) {
            headerCartBtn.click();
            return;
        }

        const overlay = document.getElementById('cart-overlay') || document.querySelector('.cart-drawer, .cart-modal');
        if (overlay) {
            overlay.classList.add('open', 'is-open', 'active');
        }
    }

    document.addEventListener('click', (e) => {
        const el = e.target instanceof Element ? e.target : e.target?.parentElement;
        const trigger = el ? el.closest('.mega-cart-trigger') : null;
        if (!trigger) return;
        e.preventDefault();
        triggerOpenCartDrawer();
    });

    document.addEventListener('DOMContentLoaded', syncMegaCartBadges);
    window.addEventListener('storage', syncMegaCartBadges);
    window.addEventListener('cart:updated', syncMegaCartBadges);
    setInterval(syncMegaCartBadges, 1000);
})();