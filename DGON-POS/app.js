
"use strict";

/* ==========================================
   DGON POS
   Design by Thăng Quang
========================================== */

const $ = id => document.getElementById(id);

const STORAGE_KEY = "dgon_pos_v3";

const DEFAULT_STORE = {
    name: "DGON Coffee & Fruit",
    address: "18 Nguyễn Oanh, P. Hạnh Thông, TP.HCM",
    phone: "0911411859",
    bank: "MB",
    account: "222204048686",
    accountName: "",
    sound: true,
    pin: "1234"
};

const CATEGORIES = [
    { id: "all", name: "Tất cả" },
    { id: "fruit", name: "Thanh long & Trà" },
    { id: "brew", name: "Cold Brew" },
    { id: "coffee", name: "Cà phê" },
    { id: "other", name: "Khác" }
];

const DEFAULT_PRODUCTS = [
    {
        id: 1,
        name: "Thanh long sữa dừa",
        category: "fruit",
        m: 25000,
        l: 30000,
        icon: "🥤"
    },
    {
        id: 2,
        name: "Trà thanh long Hibicus",
        category: "fruit",
        m: 25000,
        l: 30000,
        icon: "🍹"
    },
    {
        id: 3,
        name: "Sữa chua lắc thanh long",
        category: "fruit",
        m: 25000,
        l: 30000,
        icon: "🥤"
    },
    {
        id: 4,
        name: "Sữa chua lắc bưởi",
        category: "fruit",
        m: 25000,
        l: 30000,
        icon: "🍹"
    },
    {
        id: 5,
        name: "Cold Brew Original",
        category: "brew",
        m: 25000,
        l: 30000,
        icon: "🧋"
    },
    {
        id: 6,
        name: "Cold Brew bưởi",
        category: "brew",
        m: 30000,
        l: 35000,
        icon: "🧋"
    },
    {
        id: 7,
        name: "Cold Brew thanh long",
        category: "brew",
        m: 30000,
        l: 35000,
        icon: "🧋"
    },
    {
        id: 8,
        name: "Cà phê đen",
        category: "coffee",
        m: 18000,
        l: 22000,
        icon: "☕"
    },
    {
        id: 9,
        name: "Cà phê sữa",
        category: "coffee",
        m: 20000,
        l: 25000,
        icon: "☕"
    },
    {
        id: 10,
        name: "Bạc xỉu",
        category: "coffee",
        m: 22000,
        l: 27000,
        icon: "🥛"
    },
    {
        id: 11,
        name: "Cà phê kem muối thanh long",
        category: "coffee",
        m: 25000,
        l: 30000,
        icon: "🥤"
    }
].map(p => ({
    ...p,
    image: "",
    enableM: true,
    enableL: true,
    active: true
}));

/* ==========================================
   1. HÀM TIỆN ÍCH
========================================== */

function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

function readStorage(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch {
        return fallback;
    }
}

function money(value) {
    return Math.round(Number(value) || 0)
        .toLocaleString("vi-VN") + "đ";
}

function number(value) {
    const n = Number(value);
    return Number.isFinite(n)
        ? Math.max(0, Math.round(n))
        : 0;
}

function escapeHTML(value) {
    return String(value ?? "").replace(
        /[&<>"']/g,
        c => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[c]
    );
}

function normalize(value) {
    return String(value ?? "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d");
}

function dateKey(value = new Date()) {
    const d = new Date(value);

    return [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0")
    ].join("-");
}

function dateTime(value) {
    return new Date(value).toLocaleString("vi-VN");
}

function uid(prefix = "HD") {
    return prefix +
        Date.now().toString(36).toUpperCase() +
        Math.random().toString(36)
            .slice(2, 7).toUpperCase();
}

function categoryName(id) {
    return CATEGORIES.find(c => c.id === id)?.name
        || "Khác";
}

function paymentName(method) {
    return method === "bank"
        ? "Chuyển khoản"
        : "Tiền mặt";
}

function safeImage(value) {
    return /^data:image\/(jpeg|png|webp);base64,/i
        .test(value || "") ? value : "";
}

let toastTimer;

function notify(message) {
    $("toast").textContent = message;
    $("toast").classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        $("toast").classList.remove("show");
    }, 3000);
}

/* ==========================================
   2. KHỞI TẠO DỮ LIỆU
========================================== */

function emptyDraft() {
    return {
        id: uid(),
        cart: [],
        service: "Mang đi",
        table: "",
        note: "",
        discount: 0,
        discountType: "percent",
        payment: "cash",
        cash: 0
    };
}

function initialState() {
    return {
        version: 3,
        store: clone(DEFAULT_STORE),
        products: clone(DEFAULT_PRODUCTS),

        // Tương thích dữ liệu phiên bản trước
        orders: readStorage("df_orders", []),
        held: readStorage("df_held", []),
        draft: {
            ...emptyDraft(),
            ...readStorage("df_draft", {})
        },

        shift: readStorage("df_shift", null),
        shiftHistory: readStorage(
            "df_shift_history", []
        )
    };
}

let state = readStorage(
    STORAGE_KEY,
    initialState()
);

state.store = {
    ...DEFAULT_STORE,
    ...state.store
};

state.draft = {
    ...emptyDraft(),
    ...state.draft
};

let selectedCategory = "all";
let currentPage = "pos";
let currentReceipt = null;
let adminLoggedIn = false;
let processing = false;
let pendingImage = "";
let imageLoading = false;
let deferredInstall = null;

function commit(nextState) {

    try {

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(nextState)
        );

        state = nextState;
        return true;

    } catch (error) {

        console.error(error);

        notify(
            "Không thể lưu dữ liệu. " +
            "Hãy kiểm tra bộ nhớ trình duyệt."
        );

        return false;
    }
}

function saveState() {
    return commit(state);
}

function saveDraft() {

    state.draft.table = $("tableNumber").value;
    state.draft.note = $("orderNote").value;
    state.draft.discount = number($("discount").value);
    state.draft.discountType = $("discountType").value;
    state.draft.cash = number($("cashReceived").value);

    return saveState();
}

function restoreDraftFields() {

    const d = state.draft;

    $("tableNumber").value = d.table || "";
    $("orderNote").value = d.note || "";
    $("discount").value = d.discount || 0;
    $("discountType").value =
        d.discountType || "percent";
    $("cashReceived").value = d.cash || 0;

    $("takeawayBtn").classList.toggle(
        "active", d.service === "Mang đi"
    );

    $("dineinBtn").classList.toggle(
        "active", d.service === "Tại quán"
    );

    $("tableArea").hidden =
        d.service !== "Tại quán";

    $("cashBtn").classList.toggle(
        "active", d.payment === "cash"
    );

    $("bankBtn").classList.toggle(
        "active", d.payment === "bank"
    );

    $("cashBox").hidden = d.payment !== "cash";
    $("bankBox").hidden = d.payment !== "bank";

    $("bankConfirmed").checked = false;

    renderCart();
}

/* ==========================================
   3. ĐIỀU HƯỚNG
========================================== */

const PAGE_TITLES = {
    pos: "Bán hàng",
    orders: "Lịch sử hóa đơn",
    held: "Đơn hàng tạm",
    reports: "Báo cáo doanh thu",
    shift: "Quản lý ca bán hàng",
    settings: "Cài đặt cửa hàng"
};

function showPage(page) {

    if (!PAGE_TITLES[page]) return;

    currentPage = page;

    document.querySelectorAll(".page")
        .forEach(el => el.classList.remove("active"));

    $("page-" + page).classList.add("active");

    document.querySelectorAll(".nav-btn")
        .forEach(btn => {

            btn.classList.toggle(
                "active",
                btn.dataset.page === page
            );

        });

    $("pageTitle").textContent = PAGE_TITLES[page];

    if (page === "pos") {
        renderProducts();
        renderCart();
        renderTodayStats();
    }

    if (page === "orders") renderOrders();
    if (page === "held") renderHeld();
    if (page === "reports") renderReports();
    if (page === "shift") renderShift();
    if (page === "settings") renderSettings();

    updateMobileCart();

    window.scrollTo({
        top: 0,
        behavior: "instant"
    });
}

function scrollToCart() {

    if (currentPage !== "pos") {
        showPage("pos");
    }

    $("orderPanel").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function updateClock() {

    $("clock").textContent =
        new Date().toLocaleString("vi-VN", {
            weekday: "long",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        });
}

function updateOnlineStatus() {

    $("onlineStatus").textContent =
        navigator.onLine
            ? "● Trực tuyến"
            : "● Ngoại tuyến";

    $("onlineStatus").classList.toggle(
        "offline",
        !navigator.onLine
    );
}

/* ==========================================
   4. HIỂN THỊ THỰC ĐƠN
========================================== */

function renderCategories() {

    $("categories").innerHTML =
        CATEGORIES.map(c => `
            <button
                class="category-btn ${
                    selectedCategory === c.id
                        ? "active" : ""
                }"
                onclick="selectCategory('${c.id}')">
                ${c.name}
            </button>
        `).join("");
}

function selectCategory(category) {

    selectedCategory = category;

    renderCategories();
    renderProducts();
}

function renderProducts() {

    const keyword = normalize(
        $("productSearch").value
    );

    const products = state.products.filter(p => {

        return p.active !== false &&
            (
                selectedCategory === "all" ||
                p.category === selectedCategory
            ) &&
            normalize(p.name).includes(keyword);

    });

    $("productCount").textContent =
        products.length + " món";

    $("productGrid").innerHTML = products.map(p => {

        const image = safeImage(p.image);

        return `
            <article class="product-card">

                <div class="product-image ${
                    escapeHTML(p.category)
                }-bg">

                    ${image
                        ? `<img src="${image}"
                                alt="${escapeHTML(p.name)}">`
                        : `<span class="drink-icon">
                            ${escapeHTML(p.icon || "🥤")}
                           </span>`
                    }

                    <span class="product-tag">
                        ${categoryName(p.category)}
                    </span>

                </div>

                <div class="product-info">

                    <div class="product-name">
                        ${escapeHTML(p.name)}
                    </div>

                    <div class="size-buttons">

                        ${p.enableM !== false ? `
                            <button class="size-btn"
                                onclick="addToCart(${Number(p.id)},'M')">

                                M · 500ml

                                <strong>${money(p.m)}</strong>

                            </button>
                        ` : ""}

                        ${p.enableL !== false ? `
                            <button class="size-btn"
                                onclick="addToCart(${Number(p.id)},'L')">

                                L · 700ml

                                <strong>${money(p.l)}</strong>

                            </button>
                        ` : ""}

                    </div>

                </div>

            </article>
        `;

    }).join("") || `
        <div class="empty">
            Không tìm thấy đồ uống phù hợp.
        </div>
    `;
}

/* ==========================================
   5. GIỎ HÀNG
========================================== */

function addToCart(productId, size) {

    const product = state.products.find(
        p => Number(p.id) === Number(productId)
    );

    if (!product || product.active === false) return;

    if (size === "M" && product.enableM === false) return;
    if (size === "L" && product.enableL === false) return;

    const price = size === "M"
        ? product.m : product.l;

    let item = state.draft.cart.find(i =>
        Number(i.productId) === Number(productId) &&
        i.size === size &&
        i.price === price &&
        !i.note
    );

    if (item) {

        item.qty++;

    } else {

        state.draft.cart.push({
            key: uid("IT"),
            productId,
            name: product.name,
            size,
            price,
            qty: 1,
            note: ""
        });

    }

    renderCart();

    notify(
        "Đã thêm " + product.name + " · " + size
    );
}

function changeQty(index, delta) {

    const item = state.draft.cart[index];

    if (!item) return;

    item.qty += delta;

    if (item.qty <= 0) {
        state.draft.cart.splice(index, 1);
    }

    renderCart();
}

function removeItem(index) {

    state.draft.cart.splice(index, 1);
    renderCart();
}

function setItemNote(index, value) {

    if (!state.draft.cart[index]) return;

    state.draft.cart[index].note = value;

    saveState();
}

function renderCart() {

    const cart = state.draft.cart;

    $("orderNumber").textContent =
        "#" + state.draft.id;

    $("cartItems").innerHTML = cart.map(
        (item, index) => `

        <div class="cart-item">

            <div class="cart-name">
                ${escapeHTML(item.name)}
            </div>

            <div class="cart-meta">
                Size ${escapeHTML(item.size)}
                · ${money(item.price)}
            </div>

            <div class="cart-bottom">

                <div class="quantity">

                    <button class="qty-btn"
                            onclick="changeQty(${index},-1)">
                        −
                    </button>

                    <strong>${item.qty}</strong>

                    <button class="qty-btn"
                            onclick="changeQty(${index},1)">
                        +
                    </button>

                    <button class="danger-text"
                            onclick="removeItem(${index})">
                        ×
                    </button>

                </div>

                <strong>
                    ${money(item.price * item.qty)}
                </strong>

            </div>

            <input class="item-note"
                   placeholder="+ Ghi chú ít đá, ít đường..."
                   value="${escapeHTML(item.note || "")}"
                   oninput="setItemNote(${index},this.value)">

        </div>

    `).join("") || `

        <div class="empty">
            <div class="empty-icon">🛍</div>
            Chưa có đồ uống trong đơn hàng.<br>
            Chọn size M hoặc L để thêm món.
        </div>

    `;

    updateTotals();
}

function getTotals() {

    const cart = state.draft.cart;

    const subtotal = cart.reduce(
        (sum, item) => sum + item.price * item.qty,
        0
    );

    const count = cart.reduce(
        (sum, item) => sum + item.qty,
        0
    );

    const discountValue = number(
        $("discount").value
    );

    const discount = $("discountType").value === "percent"

        ? Math.round(
            subtotal * Math.min(100, discountValue) / 100
          )

        : Math.min(subtotal, discountValue);

    return {
        subtotal,
        count,
        discount,
        total: Math.max(0, subtotal - discount)
    };
}

function updateTotals() {

    const t = getTotals();

    $("itemCount").textContent = t.count + " ly";
    $("subtotal").textContent = money(t.subtotal);

    $("discountAmount").textContent =
        "-" + money(t.discount);

    $("total").textContent = money(t.total);

    $("payButton").disabled =
        !state.draft.cart.length || processing;

    $("bankConfirmed").checked = false;

    updateChange();

    if (state.draft.payment === "bank") {
        updateQR();
    }

    updateMobileCart();
    saveDraft();
}

function updateMobileCart() {

    const t = getTotals();

    $("mobileCount").textContent = t.count;
    $("mobileTotal").textContent = money(t.total);

    $("mobileCart").hidden =
        currentPage !== "pos" || t.count === 0;
}

function setService(service) {

    state.draft.service = service;

    $("takeawayBtn").classList.toggle(
        "active", service === "Mang đi"
    );

    $("dineinBtn").classList.toggle(
        "active", service === "Tại quán"
    );

    $("tableArea").hidden = service !== "Tại quán";

    saveDraft();
}

function clearCart() {

    if (!state.draft.cart.length) return;

    if (!confirm("Xóa đơn hàng hiện tại?")) return;

    const next = clone(state);
    next.draft = emptyDraft();

    if (!commit(next)) return;

    restoreDraftFields();
    notify("Đã xóa đơn hàng.");
}

/* ==========================================
   6. THANH TOÁN TIỀN MẶT
========================================== */

function setPayment(method) {

    state.draft.payment = method;

    $("cashBtn").classList.toggle(
        "active", method === "cash"
    );

    $("bankBtn").classList.toggle(
        "active", method === "bank"
    );

    $("cashBox").hidden = method !== "cash";
    $("bankBox").hidden = method !== "bank";

    $("bankConfirmed").checked = false;

    if (method === "bank") {
        updateQR();
    }

    saveDraft();
}

function setCash(amount) {

    $("cashReceived").value = amount;

    updateChange();
}

function setCashExact() {

    setCash(getTotals().total);
}

function updateChange() {

    const received = number(
        $("cashReceived").value
    );

    const change = received - getTotals().total;

    $("cashChange").textContent =
        change >= 0
            ? money(change)
            : "Thiếu " + money(-change);

    $("cashChange").style.color =
        change >= 0
            ? "var(--success)"
            : "var(--danger)";

    saveDraft();
}

/* ==========================================
   7. THANH TOÁN VIETQR
========================================== */

function updateQR() {

    const total = getTotals().total;

    const store = state.store;

    $("bankAccount").textContent = store.account;
    $("qrAmount").textContent = money(total);

    if (total <= 0) {

        $("qrImage").hidden = true;
        $("qrImage").removeAttribute("src");

        $("qrMessage").textContent =
            "Chưa có số tiền cần chuyển khoản.";

        return;
    }

    const params = new URLSearchParams({
        amount: String(total),
        addInfo: state.draft.id
    });

    if (store.accountName.trim()) {

        params.set(
            "accountName",
            store.accountName.trim()
        );
    }

    const url =
        "https://img.vietqr.io/image/" +
        "MB-" +
        encodeURIComponent(store.account) +
        "-compact2.png?" +
        params.toString();

    $("qrImage").onload = () => {

        $("qrImage").hidden = false;

        $("qrMessage").textContent =
            "Quét QR và kiểm tra đúng người nhận, " +
            "số tiền trước khi chuyển.";
    };

    if ($("qrImage").getAttribute("src") !== url) {

        $("qrImage").hidden = true;
        $("qrImage").src = url;

    } else if (
        $("qrImage").complete &&
        $("qrImage").naturalWidth > 0
    ) {

        $("qrImage").hidden = false;
    }

    $("qrMessage").textContent =
        "Mã QR cho đơn " + state.draft.id;
}

function qrError() {

    $("qrImage").hidden = true;
    $("qrImage").removeAttribute("src");

    $("qrMessage").textContent =
        "Không tải được QR. Kiểm tra Internet " +
        "hoặc chuyển khoản thủ công.";
}

async function copyAccount() {

    try {

        await navigator.clipboard.writeText(
            state.store.account
        );

        notify("Đã sao chép số tài khoản.");

    } catch {

        prompt(
            "Sao chép số tài khoản MB Bank:",
            state.store.account
        );
    }
}

/* ==========================================
   8. TIẾNG CHUÔNG THANH TOÁN
========================================== */

function playSuccessSound(force = false) {

    if (!state.store.sound && !force) return;

    try {

        const AudioContext =
            window.AudioContext ||
            window.webkitAudioContext;

        if (!AudioContext) return;

        const audio = new AudioContext();

        audio.resume().then(() => {

            const notes = [
                880,
                1174.66,
                1567.98,
                1760
            ];

            notes.forEach((frequency, index) => {

                const oscillator =
                    audio.createOscillator();

                const gain = audio.createGain();

                oscillator.type = "sine";
                oscillator.frequency.value = frequency;

                oscillator.connect(gain);
                gain.connect(audio.destination);

                const start =
                    audio.currentTime + index * .16;

                gain.gain.setValueAtTime(
                    .001, start
                );

                gain.gain.exponentialRampToValueAtTime(
                    .22, start + .02
                );

                gain.gain.exponentialRampToValueAtTime(
                    .001, start + .65
                );

                oscillator.start(start);
                oscillator.stop(start + .7);
            });

            setTimeout(() => {
                audio.close().catch(() => {});
            }, 1800);

        }).catch(() => {
            audio.close().catch(() => {});
        });

    } catch (error) {

        console.warn(
            "Không phát được âm thanh:",
            error
        );
    }
}

/* ==========================================
   9. XÁC NHẬN THANH TOÁN
========================================== */

function checkout() {

    if (processing) return;

    if (!state.draft.cart.length) {
        notify("Vui lòng chọn đồ uống.");
        return;
    }

    const t = getTotals();
    const d = state.draft;

    const received = number(
        $("cashReceived").value
    );

    if (
        d.service === "Tại quán" &&
        !$("tableNumber").value.trim()
    ) {

        notify("Vui lòng nhập số bàn.");
        return;
    }

    if (
        d.payment === "cash" &&
        received < t.total
    ) {

        notify("Tiền khách đưa chưa đủ.");
        return;
    }

    if (
        d.payment === "bank" &&
        t.total > 0 &&
        !$("bankConfirmed").checked
    ) {

        notify(
            "Hãy kiểm tra đã nhận đủ tiền " +
            "trước khi xác nhận."
        );

        return;
    }

    processing = true;
    $("payButton").disabled = true;

    const order = {

        id: d.id,
        createdAt: new Date().toISOString(),

        items: clone(d.cart),

        service: d.service,

        table: d.service === "Tại quán"
            ? $("tableNumber").value.trim()
            : "",

        note: $("orderNote").value.trim(),

        subtotal: t.subtotal,
        discount: t.discount,
        total: t.total,
        count: t.count,

        payment: d.payment,

        received: d.payment === "cash"
            ? received : t.total,

        change: d.payment === "cash"
            ? received - t.total : 0,

        shiftId: state.shift?.active
            ? state.shift.id : null,

        status: "paid"
    };

    if (state.orders.some(o => o.id === order.id)) {

        processing = false;
        $("payButton").disabled = false;

        notify("Đơn hàng này đã được ghi nhận.");
        return;
    }

    const next = clone(state);

    next.orders.push(order);
    next.draft = emptyDraft();

    // Lưu hóa đơn và xóa giỏ hàng trong cùng một lần ghi.
    if (!commit(next)) {

        processing = false;
        $("payButton").disabled = false;

        return;
    }

    playSuccessSound();

    processing = false;

    restoreDraftFields();
    renderTodayStats();

    showReceipt(order, true);

    notify("Thanh toán thành công!");
}

/* ==========================================
   10. QUẢN LÝ ĐƠN TẠM
========================================== */

function holdOrder() {

    if (!state.draft.cart.length) {

        notify("Chưa có đồ uống để lưu.");
        return;
    }

    saveDraft();

    const t = getTotals();

    const held = {
        ...clone(state.draft),
        createdAt: new Date().toISOString(),
        total: t.total,
        count: t.count
    };

    const next = clone(state);

    next.held.push(held);
    next.draft = emptyDraft();

    if (!commit(next)) return;

    restoreDraftFields();
    renderHeldBadge();

    notify("Đã lưu đơn hàng tạm.");
}

function renderHeldBadge() {

    $("heldBadge").textContent = state.held.length;
}

function renderHeld() {

    $("heldList").innerHTML =
        state.held.map((h, index) => {

            const items = h.cart || h.items || [];

            return `
                <div class="held-card">

                    <strong>${escapeHTML(h.id)}</strong>

                    <p class="muted">
                        ${dateTime(h.createdAt)}
                    </p>

                    <p class="muted">
                        ${escapeHTML(h.service || "Mang đi")}
                    </p>

                    <h3>${money(h.total)}</h3>

                    ${items.map(i => `
                        <p>
                            ${escapeHTML(i.name)}
                            · ${escapeHTML(i.size)}
                            × ${i.qty}
                        </p>
                    `).join("")}

                    <div class="toolbar">

                        <button class="primary-btn"
                                onclick="restoreHeld(${index})">
                            Mở đơn
                        </button>

                        <button class="secondary-btn"
                                onclick="deleteHeld(${index})">
                            Xóa
                        </button>

                    </div>

                </div>
            `;

        }).join("") || `
            <div class="empty">
                Chưa có đơn hàng đang chờ.
            </div>
        `;

    renderHeldBadge();
}

function restoreHeld(index) {

    if (state.draft.cart.length) {

        notify(
            "Hãy thanh toán hoặc lưu đơn hiện tại trước."
        );

        return;
    }

    const h = state.held[index];

    if (!h) return;

    const next = clone(state);

    next.draft = {
        ...emptyDraft(),
        ...clone(h),

        cart: clone(h.cart || h.items || []),

        discount: h.discountValue ??
            h.discount ?? 0
    };

    next.held.splice(index, 1);

    if (!commit(next)) return;

    restoreDraftFields();
    renderHeldBadge();

    showPage("pos");

    notify("Đã mở lại đơn hàng.");
}

function deleteHeld(index) {

    if (!confirm("Xóa đơn tạm này?")) return;

    const next = clone(state);

    next.held.splice(index, 1);

    if (!commit(next)) return;

    renderHeld();
    notify("Đã xóa đơn tạm.");
}

/* ==========================================
   11. LỊCH SỬ HÓA ĐƠN
========================================== */

function getFilteredOrders() {

    const keyword = normalize(
        $("orderSearch").value
    );

    const date = $("orderDate").value;
    const method = $("orderMethod").value;
    const status = $("orderStatus").value;

    return state.orders.filter(o => {

        const text = normalize(
            o.id + " " +
            o.items.map(i => i.name).join(" ")
        );

        return text.includes(keyword) &&
            (!date || dateKey(o.createdAt) === date) &&
            (method === "all" || o.payment === method) &&
            (
                status === "all" ||
                (o.status || "paid") === status
            );

    }).slice().reverse();
}

function renderOrders() {

    const orders = getFilteredOrders();

    $("orderTable").innerHTML = orders.map(o => {

        const index = state.orders.indexOf(o);

        const cancelled = o.status === "cancelled";

        return `
            <tr>

                <td>
                    <strong>${escapeHTML(o.id)}</strong>
                </td>

                <td>${dateTime(o.createdAt)}</td>

                <td>${o.count}</td>

                <td>${paymentName(o.payment)}</td>

                <td>
                    <strong>${money(o.total)}</strong>
                </td>

                <td>
                    <span class="${
                        cancelled
                            ? "status-cancelled"
                            : "status-paid"
                    }">
                        ${cancelled
                            ? "Đã hủy"
                            : "Đã thanh toán"}
                    </span>
                </td>

                <td>

                    <button class="small-btn"
                            onclick="viewOrder(${index})">
                        Chi tiết
                    </button>

                    ${!cancelled ? `
                        <button class="small-btn"
                                onclick="cancelOrder(${index})">
                            Hủy
                        </button>
                    ` : ""}

                </td>

            </tr>
        `;

    }).join("") || `
        <tr>
            <td colspan="7" class="empty">
                Không tìm thấy hóa đơn.
            </td>
        </tr>
    `;
}

function viewOrder(index) {

    const order = state.orders[index];

    if (order) {
        showReceipt(order, false);
    }
}

function requireAdmin() {

    if (adminLoggedIn) return true;

    const pin = prompt("Nhập mã PIN quản trị:");

    if (pin === state.store.pin) return true;

    if (pin !== null) {
        notify("Mã PIN không chính xác.");
    }

    return false;
}

function cancelOrder(index) {

    if (!requireAdmin()) return;

    const order = state.orders[index];

    if (!order || order.status === "cancelled") return;

    // Không sửa hóa đơn của ca đã kết thúc.
    const closedShift = state.shiftHistory.some(s =>

        (
            order.shiftId &&
            s.id === order.shiftId
        ) ||

        (
            !order.shiftId &&
            s.startedAt &&
            s.closedAt &&
            new Date(order.createdAt) >= new Date(s.startedAt) &&
            new Date(order.createdAt) <= new Date(s.closedAt)
        )
    );

    if (closedShift) {

        notify(
            "Hóa đơn thuộc ca đã kết thúc. " +
            "Không thể hủy trực tiếp."
        );

        return;
    }

    const reason = prompt("Nhập lý do hủy hóa đơn:");

    if (!reason || !reason.trim()) return;

    if (!confirm(
        "Xác nhận hủy hóa đơn " + order.id +
        "? Nếu đã nhận tiền, hãy hoàn tiền thực tế trước."
    )) return;

    const next = clone(state);

    next.orders[index].status = "cancelled";

    next.orders[index].cancelledAt =
        new Date().toISOString();

    next.orders[index].cancelReason = reason.trim();

    if (!commit(next)) return;

    renderOrders();
    renderTodayStats();

    notify("Đã hủy hóa đơn và cập nhật doanh thu.");
}

/* ==========================================
   12. HÓA ĐƠN & IN HÓA ĐƠN
========================================== */

function receiptHTML(order) {

    const store = state.store;

    return `

        <div style="text-align:center">

            <h2 style="color:#873448">
                ${escapeHTML(store.name)}
            </h2>

            <p style="font-size:11px">
                ${escapeHTML(store.address)}
            </p>

            <p style="font-size:11px">
                ${escapeHTML(store.phone)}
            </p>

            <h3 style="margin:15px 0">
                HÓA ĐƠN THANH TOÁN
            </h3>

        </div>

        <p>Mã HĐ: <b>${escapeHTML(order.id)}</b></p>

        <p>${dateTime(order.createdAt)}</p>

        <p>
            ${escapeHTML(order.service || "Mang đi")}

            ${order.table
                ? " · Bàn " + escapeHTML(order.table)
                : ""}
        </p>

        <div class="divider"></div>

        ${order.items.map(item => `

            <div class="receipt-item">

                <strong>${escapeHTML(item.name)}</strong>

                <div class="summary-row">

                    <span>
                        ${escapeHTML(item.size)}
                        × ${item.qty}
                    </span>

                    <span>
                        ${money(item.price * item.qty)}
                    </span>

                </div>

                ${item.note ? `
                    <p class="muted">
                        ${escapeHTML(item.note)}
                    </p>
                ` : ""}

            </div>

        `).join("")}

        <div class="divider"></div>

        <div class="summary-row">
            <span>Tạm tính</span>
            <span>${money(order.subtotal)}</span>
        </div>

        <div class="summary-row">
            <span>Giảm giá</span>
            <span>${money(order.discount)}</span>
        </div>

        <div class="summary-row">
            <strong>TỔNG CỘNG</strong>
            <strong>${money(order.total)}</strong>
        </div>

        <div class="summary-row">
            <span>Thanh toán</span>
            <span>${paymentName(order.payment)}</span>
        </div>

        ${order.payment === "cash" ? `

            <div class="summary-row">
                <span>Khách đưa</span>
                <span>${money(order.received)}</span>
            </div>

            <div class="summary-row">
                <span>Tiền thừa</span>
                <span>${money(order.change)}</span>
            </div>

        ` : ""}

        ${order.note ? `
            <p>Ghi chú: ${escapeHTML(order.note)}</p>
        ` : ""}

        ${order.status === "cancelled" ? `
            <p style="color:#c44860;font-weight:bold">
                HÓA ĐƠN ĐÃ HỦY
            </p>
            <p>
                Lý do: ${escapeHTML(order.cancelReason)}
            </p>
        ` : ""}

        <div style="text-align:center;margin-top:20px">

            <p>Cảm ơn quý khách!</p>

            <p style="font-size:9px;color:#a18490">
                Design by Thăng Quang
            </p>

        </div>

    `;
}

function showReceipt(order, isNew) {

    currentReceipt = order;

    $("receiptSuccess").hidden = !isNew;

    $("receiptTitle").textContent =
        isNew
            ? "Thanh toán thành công!"
            : "Chi tiết hóa đơn";

    $("receiptContent").innerHTML =
        receiptHTML(order);

    $("receiptModal").classList.add("show");
}

function closeModal(id) {

    $(id).classList.remove("show");
}

function printReceipt() {

    if (!currentReceipt) return;

    const win = window.open(
        "",
        "_blank",
        "width=420,height=750"
    );

    if (!win) {

        notify("Hãy cho phép cửa sổ bật lên để in.");
        return;
    }

    win.document.write(`

        <!DOCTYPE html>
        <html lang="vi">

        <head>

            <meta charset="UTF-8">

            <title>
                ${escapeHTML(currentReceipt.id)}
            </title>

            <style>

                @page {
                    margin: 4mm;
                }

                body {
                    font-family: Arial,sans-serif;
                    font-size: 12px;
                    width: 72mm;
                    max-width: 100%;
                    margin: auto;
                    color: #000;
                }

                h2 {
                    font-size: 19px;
                }

                h3 {
                    font-size: 14px;
                }

                p {
                    margin: 5px 0;
                }

                .summary-row {
                    display: flex;
                    justify-content: space-between;
                    gap: 8px;
                    margin: 8px 0;
                }

                .divider {
                    border-top: 1px dashed #aaa;
                    margin: 12px 0;
                }

                .receipt-item {
                    margin: 10px 0;
                }

                .muted {
                    font-size: 10px;
                }

            </style>

        </head>

        <body>
            ${receiptHTML(currentReceipt)}
        </body>

        </html>

    `);

    win.document.close();
    win.focus();

    setTimeout(() => win.print(), 250);
}

/* ==========================================
   13. THỐNG KÊ DOANH THU
========================================== */

function paidOrders() {

    return state.orders.filter(
        o => o.status !== "cancelled"
    );
}

function sumOrders(orders) {

    return orders.reduce(
        (sum, o) => sum + Number(o.total),
        0
    );
}

function renderTodayStats() {

    const today = dateKey();

    const data = paidOrders().filter(
        o => dateKey(o.createdAt) === today
    );

    $("todayRevenue").textContent =
        money(sumOrders(data));

    $("todayOrders").textContent = data.length;
}

function reportOrders() {

    const period = $("reportPeriod").value;
    const today = dateKey();

    const weekStart = new Date();

    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(weekStart.getDate() - 6);

    return paidOrders().filter(o => {

        const day = dateKey(o.createdAt);

        if (period === "today") {

            return day === today;
        }

        if (period === "week") {

            return new Date(o.createdAt) >= weekStart;
        }

        if (period === "month") {

            return day.slice(0, 7) === today.slice(0, 7);
        }

        return true;
    });
}

function renderReports() {

    const data = reportOrders();

    const revenue = sumOrders(data);

    const cash = sumOrders(
        data.filter(o => o.payment === "cash")
    );

    const bank = sumOrders(
        data.filter(o => o.payment === "bank")
    );

    const cups = data.reduce(
        (sum, o) => sum + Number(o.count || 0),
        0
    );

    $("reportRevenue").textContent = money(revenue);
    $("reportOrders").textContent = data.length;
    $("reportCash").textContent = money(cash);
    $("reportBank").textContent = money(bank);
    $("reportCups").textContent = cups;

    $("reportAverage").textContent = money(
        data.length ? revenue / data.length : 0
    );

    $("paymentChart").innerHTML = [

        { name: "Tiền mặt", value: cash },
        { name: "Chuyển khoản", value: bank }

    ].map(x => `

        <div class="bar-row">

            <div class="summary-row">

                <span>${x.name}</span>

                <strong>${money(x.value)}</strong>

            </div>

            <div class="bar-track">

                <div class="bar-fill"
                     style="width:${
                        revenue
                            ? x.value / revenue * 100
                            : 0
                     }%">
                </div>

            </div>

        </div>

    `).join("");

    const sales = new Map();

    data.forEach(order => {

        order.items.forEach(item => {

            sales.set(
                item.name,
                (sales.get(item.name) || 0) + item.qty
            );

        });

    });

    const ranking = [...sales.entries()]
        .sort((a, b) => b[1] - a[1]);

    const max = ranking[0]?.[1] || 1;

    $("bestSellers").innerHTML = ranking.map(
        ([name, qty], index) => `

        <div class="bar-row">

            <div class="summary-row">

                <span>
                    ${index + 1}.
                    ${escapeHTML(name)}
                </span>

                <strong>${qty} ly</strong>

            </div>

            <div class="bar-track">

                <div class="bar-fill"
                     style="width:${qty / max * 100}%">
                </div>

            </div>

        </div>

    `).join("") || `
        <div class="empty">
            Chưa có dữ liệu bán hàng.
        </div>
    `;

    renderRevenueChart();
}

function renderRevenueChart() {

    const days = [];

    for (let i = 6; i >= 0; i--) {

        const d = new Date();

        d.setDate(d.getDate() - i);

        const key = dateKey(d);

        const revenue = sumOrders(
            paidOrders().filter(
                o => dateKey(o.createdAt) === key
            )
        );

        days.push({
            label: d.getDate() + "/" + (d.getMonth() + 1),
            revenue
        });
    }

    const max = Math.max(
        1,
        ...days.map(d => d.revenue)
    );

    $("revenueChart").innerHTML = days.map(d => `

        <div class="chart-column">

            <strong title="${money(d.revenue)}">

                ${d.revenue >= 1000
                    ? Math.round(d.revenue / 1000) + "k"
                    : d.revenue}

            </strong>

            <div class="chart-bar"
                 style="height:${
                    Math.max(2, d.revenue / max * 155)
                 }px">
            </div>

            <small>${d.label}</small>

        </div>

    `).join("");
}

/* ==========================================
   14. XUẤT CSV
========================================== */

function downloadFile(content, filename, type) {

    const blob = new Blob([content], { type });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = filename;

    document.body.appendChild(link);

    link.click();
    link.remove();

    setTimeout(() => {
        URL.revokeObjectURL(url);
    }, 1500);
}

function csvCell(value) {

    let text = String(value ?? "");

    // Hạn chế công thức ngoài ý muốn khi mở Excel.
    if (/^[=+\-@\t\r]/.test(text)) {
        text = "'" + text;
    }

    return '"' + text.replace(/"/g, '""') + '"';
}

function exportCSV() {

    const data = getFilteredOrders();

    if (!data.length) {

        notify("Không có hóa đơn để xuất.");
        return;
    }

    const rows = [

        [
            "Mã hóa đơn",
            "Thời gian",
            "Số ly",
            "Tạm tính",
            "Giảm giá",
            "Tổng tiền",
            "Thanh toán",
            "Trạng thái",
            "Ghi chú"
        ],

        ...data.map(o => [
            o.id,
            dateTime(o.createdAt),
            o.count,
            o.subtotal,
            o.discount,
            o.total,
            paymentName(o.payment),
            o.status === "cancelled"
                ? "Đã hủy"
                : "Đã thanh toán",
            o.note || ""
        ])

    ];

    const csv = "\uFEFF" + rows.map(
        row => row.map(csvCell).join(",")
    ).join("\r\n");

    downloadFile(
        csv,
        "DGON_HoaDon_" + dateKey() + ".csv",
        "text/csv;charset=utf-8;"
    );

    notify("Đã xuất file CSV.");
}

/* ==========================================
   15. QUẢN LÝ CA BÁN HÀNG
========================================== */

function openShift() {

    if (state.shift?.active) {

        notify("Đang có ca chưa kết thúc.");
        return;
    }

    const next = clone(state);

    next.shift = {

        id: uid("CA"),
        active: true,
        startedAt: new Date().toISOString(),

        opening: number($("openingCash").value),
        income: 0,
        expense: 0,
        actual: 0
    };

    if (!commit(next)) return;

    renderShift();

    notify("Đã mở ca bán hàng.");
}

function getShiftTotals() {

    const shift = state.shift;

    const orders = shift?.active

        ? paidOrders().filter(o => {

            if (o.shiftId && shift.id) {
                return o.shiftId === shift.id;
            }

            return new Date(o.createdAt) >=
                new Date(shift.startedAt);

        })

        : [];

    const cashSales = sumOrders(
        orders.filter(o => o.payment === "cash")
    );

    const bankSales = sumOrders(
        orders.filter(o => o.payment === "bank")
    );

    const opening = number($("openingCash").value);
    const income = number($("otherIncome").value);
    const expense = number($("otherExpense").value);
    const actual = number($("actualCash").value);

    const expected =
        opening + cashSales + income - expense;

    return {

        opening,
        income,
        expense,
        actual,
        cashSales,
        bankSales,
        expected,

        difference: actual - expected
    };
}

function calculateShift() {

    const t = getShiftTotals();

    $("shiftCashSales").textContent =
        money(t.cashSales);

    $("shiftBankSales").textContent =
        money(t.bankSales);

    $("expectedCash").textContent =
        money(t.expected);

    $("cashDifference").textContent =
        money(t.difference);

    $("cashDifference").style.color =
        t.difference === 0
            ? "var(--success)"
            : "var(--danger)";

    if (state.shift?.active) {

        Object.assign(state.shift, {

            opening: t.opening,
            income: t.income,
            expense: t.expense,
            actual: t.actual

        });

        saveState();
    }
}

function renderShift() {

    const shift = state.shift;

    $("shiftStatus").textContent = shift?.active

        ? "Đang mở từ " + dateTime(shift.startedAt)

        : "Chưa mở ca";

    $("openingCash").value = shift?.opening || 0;
    $("otherIncome").value = shift?.income || 0;
    $("otherExpense").value = shift?.expense || 0;
    $("actualCash").value = shift?.actual || 0;

    calculateShift();

    $("shiftHistory").innerHTML =
        state.shiftHistory.slice().reverse().map(s => `

            <tr>

                <td>${dateTime(s.closedAt)}</td>
                <td>${money(s.expected)}</td>
                <td>${money(s.actual)}</td>
                <td>${money(s.difference)}</td>

            </tr>

        `).join("") || `

            <tr>
                <td colspan="4" class="empty">
                    Chưa có lịch sử kết ca.
                </td>
            </tr>

        `;
}

function closeShift() {

    if (!state.shift?.active) {

        notify("Chưa có ca đang mở.");
        return;
    }

    const t = getShiftTotals();

    if (!confirm(

        "Kết thúc ca bán hàng?\n" +
        "Tiền dự kiến: " + money(t.expected) + "\n" +
        "Thực tế: " + money(t.actual) + "\n" +
        "Chênh lệch: " + money(t.difference)

    )) return;

    const next = clone(state);

    next.shiftHistory.push({

        ...next.shift,
        ...t,

        active: false,
        closedAt: new Date().toISOString()

    });

    next.shift = null;

    if (!commit(next)) return;

    renderShift();

    notify("Đã kết thúc ca bán hàng.");
}

/* ==========================================
   16. ĐĂNG NHẬP ADMIN
========================================== */

function loginAdmin() {

    const pin = $("adminPin").value;

    if (pin !== state.store.pin) {

        notify("Mã PIN không chính xác.");
        return;
    }

    adminLoggedIn = true;

    $("adminPin").value = "";

    renderSettings();

    notify("Đăng nhập quản trị thành công.");
}

function logoutAdmin() {

    adminLoggedIn = false;

    closeModal("productModal");
    renderSettings();

    notify("Đã đăng xuất quản trị.");
}

function renderSettings() {

    $("adminLogin").hidden = adminLoggedIn;
    $("adminContent").hidden = !adminLoggedIn;

    if (!adminLoggedIn) return;

    const store = state.store;

    $("storeName").value = store.name;
    $("storePhone").value = store.phone;
    $("storeAddress").value = store.address;
    $("storeAccount").value = store.account;
    $("storeAccountName").value = store.accountName;
    $("soundEnabled").checked = store.sound;

    renderAdminProducts();
}

function changePin() {

    if (!adminLoggedIn) return;

    const oldPin = $("oldPin").value;
    const newPin = $("newPin").value;

    if (oldPin !== state.store.pin) {

        notify("PIN hiện tại không chính xác.");
        return;
    }

    if (!/^\d{4,12}$/.test(newPin)) {

        notify("PIN mới phải gồm từ 4 đến 12 chữ số.");
        return;
    }

    const next = clone(state);

    next.store.pin = newPin;

    if (!commit(next)) return;

    $("oldPin").value = "";
    $("newPin").value = "";

    notify("Đã đổi mã PIN.");
}

/* ==========================================
   17. QUẢN LÝ ĐỒ UỐNG
========================================== */

function renderAdminProducts() {

    $("adminProducts").innerHTML =
        state.products.map((p, index) => `

            <tr>

                <td>
                    <strong>${escapeHTML(p.name)}</strong>
                </td>

                <td>${categoryName(p.category)}</td>

                <td>
                    ${p.enableM !== false
                        ? money(p.m)
                        : "Không bán"}
                </td>

                <td>
                    ${p.enableL !== false
                        ? money(p.l)
                        : "Không bán"}
                </td>

                <td>

                    <span class="${
                        p.active !== false
                            ? "status-paid"
                            : "status-cancelled"
                    }">

                        ${p.active !== false
                            ? "Đang bán"
                            : "Ngừng bán"}

                    </span>

                </td>

                <td>

                    <button class="small-btn"
                            onclick="openProductModal(${index})">
                        Sửa
                    </button>

                    <button class="small-btn"
                            onclick="toggleProduct(${index})">

                        ${p.active !== false
                            ? "Ẩn"
                            : "Hiện"}

                    </button>

                    <button class="small-btn"
                            onclick="deleteProduct(${index})">
                        Xóa
                    </button>

                </td>

            </tr>

        `).join("") || `

            <tr>
                <td colspan="6" class="empty">
                    Chưa có đồ uống.
                </td>
            </tr>

        `;
}

function openProductModal(index = -1) {

    if (!adminLoggedIn) return;

    const p = state.products[index];

    $("productForm").reset();

    $("editProductId").value = p ? p.id : "";

    $("productModalTitle").textContent =
        p ? "Chỉnh sửa đồ uống" : "Thêm đồ uống";

    $("productName").value = p?.name || "";

    $("productCategory").value =
        p?.category || "fruit";

    $("priceM").value = p?.m ?? "";
    $("priceL").value = p?.l ?? "";

    $("enableM").checked = p?.enableM !== false;
    $("enableL").checked = p?.enableL !== false;

    $("productActive").checked =
        p?.active !== false;

    pendingImage = safeImage(p?.image);

    $("imagePreview").hidden = !pendingImage;

    if (pendingImage) {

        $("imagePreview").src = pendingImage;
    }

    $("productModal").classList.add("show");
}

function removeProductImage() {

    pendingImage = "";

    $("productImage").value = "";

    $("imagePreview").hidden = true;
    $("imagePreview").removeAttribute("src");
}

function compressImage(file) {

    return new Promise((resolve, reject) => {

        if (!file.type.startsWith("image/")) {

            reject(new Error("File không phải hình ảnh."));
            return;
        }

        if (file.size > 15 * 1024 * 1024) {

            reject(new Error("Ảnh vượt quá 15MB."));
            return;
        }

        const reader = new FileReader();

        reader.onerror = reject;

        reader.onload = () => {

            const img = new Image();

            img.onerror = reject;

            img.onload = () => {

                const max = 480;

                const scale = Math.min(
                    1,
                    max / Math.max(img.width, img.height)
                );

                const canvas =
                    document.createElement("canvas");

                canvas.width =
                    Math.max(1, Math.round(img.width * scale));

                canvas.height =
                    Math.max(1, Math.round(img.height * scale));

                const ctx = canvas.getContext("2d");

                ctx.fillStyle = "#ffffff";

                ctx.fillRect(
                    0, 0,
                    canvas.width,
                    canvas.height
                );

                ctx.drawImage(
                    img,
                    0, 0,
                    canvas.width,
                    canvas.height
                );

                resolve(
                    canvas.toDataURL("image/jpeg", .7)
                );
            };

            img.src = reader.result;
        };

        reader.readAsDataURL(file);
    });
}

async function handleProductImage(event) {

    const file = event.target.files[0];

    if (!file) return;

    imageLoading = true;

    try {

        pendingImage = await compressImage(file);

        $("imagePreview").src = pendingImage;
        $("imagePreview").hidden = false;

    } catch {

        notify("Không thể xử lý ảnh đã chọn.");

    } finally {

        imageLoading = false;
    }
}

function saveProduct(event) {

    event.preventDefault();

    if (!adminLoggedIn) return;

    if (imageLoading) {

        notify("Đang xử lý hình ảnh.");
        return;
    }

    const name = $("productName").value.trim();

    const category = $("productCategory").value;

    const enableM = $("enableM").checked;
    const enableL = $("enableL").checked;

    const m = number($("priceM").value);
    const l = number($("priceL").value);

    if (!name) {

        notify("Vui lòng nhập tên đồ uống.");
        return;
    }

    if (!enableM && !enableL) {

        notify("Phải chọn ít nhất một size.");
        return;
    }

    if (
        (enableM && m <= 0) ||
        (enableL && l <= 0)
    ) {

        notify("Giá đồ uống phải lớn hơn 0.");
        return;
    }

    const editId = $("editProductId").value;

    const next = clone(state);

    const index = next.products.findIndex(
        p => String(p.id) === editId
    );

    const product = {

        id: index >= 0
            ? next.products[index].id
            : Date.now(),

        name,
        category,
        m,
        l,
        enableM,
        enableL,

        active: $("productActive").checked,

        image: pendingImage,

        icon: category === "coffee"
            ? "☕"
            : category === "brew"
                ? "🧋"
                : "🥤"
    };

    if (index >= 0) {

        next.products[index] = product;

    } else {

        next.products.push(product);
    }

    if (!commit(next)) return;

    closeModal("productModal");

    renderAdminProducts();
    renderProducts();

    notify("Đã lưu thông tin đồ uống.");
}

function toggleProduct(index) {

    if (!adminLoggedIn) return;

    const next = clone(state);

    if (!next.products[index]) return;

    next.products[index].active =
        next.products[index].active === false;

    if (!commit(next)) return;

    renderAdminProducts();
    renderProducts();

    notify("Đã cập nhật trạng thái đồ uống.");
}

function deleteProduct(index) {

    if (!adminLoggedIn) return;

    const product = state.products[index];

    if (!product) return;

    if (!confirm(
        "Xóa " + product.name +
        " khỏi thực đơn? Hóa đơn cũ vẫn được giữ lại."
    )) return;

    const next = clone(state);

    next.products.splice(index, 1);

    if (!commit(next)) return;

    renderAdminProducts();
    renderProducts();

    notify("Đã xóa đồ uống.");
}

/* ==========================================
   18. CẤU HÌNH CỬA HÀNG
========================================== */

function saveStore(event) {

    event.preventDefault();

    if (!adminLoggedIn) return;

    const account = $("storeAccount").value.trim();

    if (!/^\d{6,30}$/.test(account)) {

        notify("Số tài khoản không hợp lệ.");
        return;
    }

    const next = clone(state);

    next.store = {

        ...next.store,

        name: $("storeName").value.trim(),
        phone: $("storePhone").value.trim(),
        address: $("storeAddress").value.trim(),

        bank: "MB",
        account,

        accountName:
            $("storeAccountName").value.trim(),

        sound: $("soundEnabled").checked
    };

    if (!next.store.name) {

        notify("Tên cửa hàng không được để trống.");
        return;
    }

    if (!commit(next)) return;

    $("bankConfirmed").checked = false;

    if (state.draft.payment === "bank") {
        updateQR();
    }

    notify("Đã lưu cài đặt cửa hàng.");
}

/* ==========================================
   19. SAO LƯU & KHÔI PHỤC
========================================== */

function backupData() {

    if (!adminLoggedIn) return;

    saveDraft();

    downloadFile(

        JSON.stringify(state, null, 2),

        "DGON_Backup_" + dateKey() + ".json",

        "application/json;charset=utf-8"

    );

    notify("Đã tạo bản sao lưu dữ liệu.");
}

function validateBackup(data) {

    const validMoney = n =>
        Number.isSafeInteger(n) && n >= 0;

    const validItems = items =>

        Array.isArray(items) &&

        items.every(i =>

            typeof i.name === "string" &&
            ["M", "L"].includes(i.size) &&
            validMoney(i.price) &&
            Number.isSafeInteger(i.qty) &&
            i.qty > 0

        );

    if (
        !data ||
        data.version !== 3 ||
        !data.store ||
        !Array.isArray(data.products) ||
        !Array.isArray(data.orders) ||
        !Array.isArray(data.held) ||
        !Array.isArray(data.shiftHistory) ||
        !data.draft
    ) return false;

    if (
        typeof data.store.name !== "string" ||
        typeof data.store.accountName !== "string" ||
        !/^\d{6,30}$/.test(data.store.account) ||
        !/^\d{4,12}$/.test(data.store.pin)
    ) return false;

    if (!data.products.every(p =>

        Number.isSafeInteger(p.id) &&
        typeof p.name === "string" &&
        CATEGORIES.some(c =>
            c.id === p.category && c.id !== "all"
        ) &&
        validMoney(p.m) &&
        validMoney(p.l)

    )) return false;

    if (!data.orders.every(o =>

        typeof o.id === "string" &&
        !Number.isNaN(Date.parse(o.createdAt)) &&
        validItems(o.items) &&
        validMoney(o.total) &&
        validMoney(o.subtotal) &&
        validMoney(o.discount) &&
        validMoney(o.count) &&
        ["cash", "bank"].includes(o.payment)

    )) return false;

    if (
        new Set(data.orders.map(o => o.id)).size !==
        data.orders.length
    ) return false;

    if (!validItems(data.draft.cart)) return false;

    if (!data.held.every(h =>
        validItems(h.cart || h.items)
    )) return false;

    return true;
}

async function restoreData(event) {

    if (!adminLoggedIn) return;

    const file = event.target.files[0];

    if (!file) return;

    try {

        const data = JSON.parse(await file.text());

        if (!validateBackup(data)) {

            notify("File sao lưu không hợp lệ.");
            return;
        }

        if (!confirm(

            "Khôi phục dữ liệu sẽ thay thế toàn bộ " +
            "dữ liệu DGON hiện tại. Bạn có chắc chắn?"

        )) return;

        if (!commit(data)) return;

        adminLoggedIn = false;

        restoreDraftFields();
        renderProducts();
        renderTodayStats();
        renderHeldBadge();

        showPage("pos");

        notify("Đã khôi phục dữ liệu thành công.");

    } catch (error) {

        console.error(error);

        notify("Không thể đọc file sao lưu.");

    } finally {

        event.target.value = "";
    }
}

/* ==========================================
   20. PWA - CÀI ĐẶT ỨNG DỤNG
========================================== */

window.addEventListener(
    "beforeinstallprompt",
    event => {

        event.preventDefault();

        deferredInstall = event;

        $("installBtn").textContent =
            "↓ Cài đặt DGON POS";
    }
);

async function installApp() {

    if (deferredInstall) {

        await deferredInstall.prompt();

        await deferredInstall.userChoice;

        deferredInstall = null;

    } else {

        alert(

            "Cài đặt DGON POS:\n\n" +

            "Android: Chrome → menu ⋮ → " +
            "Cài đặt ứng dụng hoặc Thêm vào màn hình chính.\n\n" +

            "iPhone: Safari → Chia sẻ → " +
            "Thêm vào màn hình chính.\n\n" +

            "Máy tính: Chrome hoặc Edge → " +
            "menu trình duyệt → Cài đặt ứng dụng."

        );
    }
}

window.addEventListener("appinstalled", () => {

    deferredInstall = null;

    notify("Đã cài đặt DGON POS.");
});

function registerServiceWorker() {

    if (
        "serviceWorker" in navigator &&
        window.isSecureContext
    ) {

        navigator.serviceWorker.register("./sw.js")
            .catch(error => {

                console.warn(
                    "Service Worker:",
                    error
                );
            });
    }
}

/* ==========================================
   21. KHỞI TẠO
========================================== */

function initialize() {

    document.querySelectorAll(".nav-btn")
        .forEach(btn => {

            btn.addEventListener("click", () => {

                showPage(btn.dataset.page);
            });

        });

    $("productForm").addEventListener(
        "submit",
        saveProduct
    );

    $("productImage").addEventListener(
        "change",
        handleProductImage
    );

    $("storeForm").addEventListener(
        "submit",
        saveStore
    );

    $("restoreFile").addEventListener(
        "change",
        restoreData
    );

    $("installBtn").addEventListener(
        "click",
        installApp
    );

    window.addEventListener(
        "online",
        updateOnlineStatus
    );

    window.addEventListener(
        "offline",
        updateOnlineStatus
    );

    document.addEventListener(
        "keydown",
        event => {

            if (event.key === "Escape") {

                closeModal("receiptModal");
                closeModal("productModal");
            }
        }
    );

    // Cảnh báo khi dữ liệu thay đổi từ tab khác.
    window.addEventListener("storage", event => {

        if (event.key === STORAGE_KEY) {

            alert(
                "Dữ liệu DGON vừa thay đổi từ tab khác. " +
                "Trang sẽ tải lại để đồng bộ."
            );

            location.reload();
        }
    });

    renderCategories();
    renderProducts();

    restoreDraftFields();

    renderTodayStats();
    renderHeldBadge();

    updateClock();
    updateOnlineStatus();

    setInterval(updateClock, 1000);

    registerServiceWorker();
}

initialize();
