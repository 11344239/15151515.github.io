// js/app.js

// --- 資料中心 (State Management) ---
let user = JSON.parse(localStorage.getItem('N_USER')) || null;
let coins = parseInt(localStorage.getItem('N_COIN')) || 0;
let coupons = JSON.parse(localStorage.getItem('N_COUPON')) || [
    {id: 'c1', name: '新戶免運券', type: 'ship'}, 
    {id: 'c2', name: '粉絲免運券', type: 'ship'},
    {id: 'c3', name: '活動免運券', type: 'ship'}
];
let cards = JSON.parse(localStorage.getItem('N_CARD')) || [];
let wish = JSON.parse(localStorage.getItem('N_WISH')) || [];
let owned = JSON.parse(localStorage.getItem('N_OWNED')) || [];
let cart = JSON.parse(localStorage.getItem('N_CART')) || [];
let searchHistory = JSON.parse(localStorage.getItem('N_SEARCH_HIST')) || [];
let posts = JSON.parse(localStorage.getItem('N_POST')) || [
    {id: 1, user: "科技狂", text: "這款智能佛珠太強了！", img: "images/photo2.jpg", likes: 10, likedUsers: []}
];

let currentPage = 1;

// --- 初始化 ---
window.onload = () => {
    if(!user) {
        document.getElementById('login-overlay').style.display = 'flex';
    } else {
        document.getElementById('login-overlay').style.display = 'none';
        updateUI();
    }
    checkSignStatus();
    renderFeed(); renderShop(); renderOwned(); renderWish(); renderCart(); renderSearchHistory();
};

// --- 視圖切換與登入 ---
function toggleView(view) {
    document.getElementById('view-login').style.display = view === 'register' ? 'none' : 'block';
    document.getElementById('view-register').style.display = view === 'register' ? 'block' : 'none';
}

function handleLogin() {
    const n = document.getElementById('login-name').value;
    const p = document.getElementById('login-phone').value;
    const addr = document.getElementById('login-address').value;
    // 簡單的電話號碼清理：移除空格或橫槓
    const cleanPhone = p.replace(/[^0-9]/g, '');

    if(!n || !cleanPhone || !addr) return alert("所有欄位必填");
    if(!/^[\u4e00-\u9fa5·]+$/.test(n)) return alert("姓名限中文");
    if(!/^\d{10}$/.test(cleanPhone)) return alert("電話須為10碼數字");
    if(!/^[\u4e00-\u9fa5]+$/.test(addr)) return alert("收件地址只能輸入中文");
    
    user = { name: n, phone: cleanPhone, address: addr, isAuth: false };
    localStorage.setItem('N_USER', JSON.stringify(user));
    localStorage.setItem('N_COUPON', JSON.stringify(coupons));
    document.getElementById('login-overlay').style.display = 'none';
    updateUI();
    navTo('shop', document.querySelectorAll('.nav-item')[1]);
}

function handleSignUp() {
    const acc = document.getElementById('reg-account').value;
    const email = document.getElementById('reg-email').value;
    let phone = document.getElementById('reg-phone').value;
    const pass = document.getElementById('reg-pass').value;
    
    phone = phone.replace(/[^0-9]/g, ''); // 清理電話
    document.querySelectorAll('.error-msg').forEach(e => e.style.display = 'none');
    
    let isValid = true;
    if(!acc || !email || !phone || !pass) return alert("所有欄位必填");
    if(!/^[\u4e00-\u9fa5·]+$/.test(acc)) { document.getElementById('err-name').style.display = 'block'; document.getElementById('err-name').innerText = "格式錯誤：姓名限中文"; isValid = false; }
    if(!/@gmail\.com$/i.test(email)) { document.getElementById('err-email').style.display = 'block'; document.getElementById('err-email').innerText = "格式錯誤：需為 @gmail.com"; isValid = false; }
    if(!/^\d{10}$/.test(phone)) { document.getElementById('err-phone').style.display = 'block'; document.getElementById('err-phone').innerText = "格式錯誤：需為 10 碼數字"; isValid = false; }
    if(pass.length < 8 || !/[a-zA-Z]/.test(pass) || !/[\u4e00-\u9fa5]/.test(pass)) { document.getElementById('err-pass').style.display = 'block'; document.getElementById('err-pass').innerText = "格式錯誤：需含中英文且至少8碼"; isValid = false; }
    
    if(!isValid) return;
    
    user = { name: acc, phone: phone, email: email, isAuth: false };
    alert("註冊成功！");
    localStorage.setItem('N_USER', JSON.stringify(user));
    localStorage.setItem('N_COUPON', JSON.stringify(coupons));
    document.getElementById('login-overlay').style.display = 'none';
    updateUI();
    navTo('shop', document.querySelectorAll('.nav-item')[1]);
}

function logout() { localStorage.clear(); location.reload(); }
function updateUI() {
    document.getElementById('u-name').innerText = user.name;
    document.getElementById('u-phone').innerText = user.phone;
    document.getElementById('u-av').innerText = user.name[0];
    document.getElementById('coin-val').innerText = coins;
}

// --- 商店 & 分頁 ---
function saveSearch(term) {
    if(!term.trim()) return;
    searchHistory = searchHistory.filter(t => t !== term);
    searchHistory.unshift(term);
    if(searchHistory.length > 10) searchHistory.pop();
    localStorage.setItem('N_SEARCH_HIST', JSON.stringify(searchHistory));
    renderSearchHistory();
}
function renderSearchHistory() {
    const box = document.getElementById('search-history-box');
    if(searchHistory.length === 0) { box.style.display = 'none'; return; }
    box.style.display = 'block';
    let html = searchHistory.map(term => `<span class="history-tag" onclick="applySearch('${term}')">${term}</span>`).join('');
    html += `<span class="clear-history" onclick="clearSearchHistory()">清除</span>`;
    box.innerHTML = html;
}
function applySearch(term) { document.getElementById('shopSearch').value = term; resetPageAndSearch(); }
function clearSearchHistory() { if(confirm('確定清除？')) { searchHistory = []; localStorage.removeItem('N_SEARCH_HIST'); renderSearchHistory(); } }
function resetPageAndSearch() { currentPage = 1; renderShop(); }
function changePage(delta) { currentPage += delta; renderShop(); }
function renderShop() {
    const q = document.getElementById('shopSearch').value.toLowerCase();
    const list = document.getElementById('shop-list');
    const filtered = products.filter(p => p.name.toLowerCase().includes(q));
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    if (currentPage < 1) currentPage = 1;
    if (currentPage > totalPages && totalPages > 0) currentPage = totalPages;
    const start = (currentPage - 1) * itemsPerPage;
    const pageItems = filtered.slice(start, start + itemsPerPage);
    if(filtered.length === 0) { list.innerHTML = "<p style='width:200%; text-align:center; color:#999;'>找不到商品</p>"; document.getElementById('pagination-ui').style.display = 'none'; return; }
    list.innerHTML = pageItems.map(p => `
        <div class="product-card">
            <img src="${p.img}" class="product-img" onerror="this.src='https://via.placeholder.com/300'">
            <div class="product-info"><h4 style="margin:0;">${p.name}</h4><div style="color:var(--danger);font-weight:bold;">$${p.price}</div><div style="display:flex;gap:5px;"><button class="btn-buy" style="background:#f0f0f0;color:#666;flex:1;" onclick="addToWish(${p.id})">❤️</button><button class="btn-buy" style="flex:3;" onclick="addToCart(${p.id})">加入購物車</button></div></div>
        </div>`).join('');
    document.getElementById('pagination-ui').style.display = 'flex';
    document.getElementById('page-indicator').innerText = `第 ${currentPage} / ${totalPages || 1} 頁`;
    document.getElementById('btn-prev').disabled = (currentPage === 1);
    document.getElementById('btn-next').disabled = (currentPage === totalPages || totalPages === 0);
}

// --- 購物車與結帳 ---
function addToCart(id) {
    const p = products.find(i => i.id === id);
    const item = cart.find(i => i.id === id);
    if(item) { item.qty++; } else { cart.push({...p, qty: 1}); }
    localStorage.setItem('N_CART', JSON.stringify(cart));
    alert(`已將 ${p.name} 加入購物車`); renderCart();
}
function renderCart() {
    const container = document.getElementById('cart-items');
    let total = 0;
    if(cart.length === 0) { container.innerHTML = "<p style='text-align:center;color:gray;'>購物車是空的</p>"; } 
    else {
        container.innerHTML = cart.map(item => {
            total += item.price * item.qty;
            return `<div class="cart-item"><img src="${item.img}" class="cart-img" onerror="this.src='https://via.placeholder.com/60'"><div style="flex:1;"><div style="font-weight:bold;">${item.name}</div><div style="color:var(--danger);">$${item.price}</div><div class="qty-control"><button class="qty-btn" onclick="adjustQty(${item.id}, -1)">-</button><span>${item.qty}</span><button class="qty-btn" onclick="adjustQty(${item.id}, 1)">+</button></div></div></div>`;
        }).join('');
    }
    document.getElementById('cart-total').innerText = total;
}
function adjustQty(id, change) {
    const item = cart.find(i => i.id === id);
    if(item) { item.qty += change; if(item.qty <= 0) cart = cart.filter(i => i.id !== id); localStorage.setItem('N_CART', JSON.stringify(cart)); renderCart(); }
}

function preCheckout() {
    if(cart.length === 0) return alert("購物車是空的！");
    openCheckoutModal();
}

function openCheckoutModal() {
    document.getElementById('chk-name').innerText = user.name;
    document.getElementById('chk-phone').innerText = user.phone;
    document.getElementById('chk-addr').innerText = user.address;
    
    const list = document.getElementById('checkout-list');
    
    list.innerHTML = cart.map(item => {
        return `<div class="checkout-item"><span>${item.name} <small>x${item.qty}</small></span><span>$${item.price * item.qty}</span></div>`;
    }).join('');

    const select = document.getElementById('pay-method');
    select.innerHTML = '<option value="cod">💵 貨到付款</option>';
    if(cards.length > 0) {
        cards.forEach((c, idx) => {
            let num = typeof c === 'string' ? c : c.number;
            const opt = document.createElement('option');
            opt.value = "card-" + idx;
            opt.innerText = `💳 信用卡 (尾號${num.slice(-4)})`;
            select.appendChild(opt);
        });
        const mgmt = document.createElement('option');
        mgmt.value = "card-setup";
        mgmt.innerText = "⚙️ 管理/新增信用卡...";
        select.appendChild(mgmt);
    } else {
        const add = document.createElement('option');
        add.value = "card-setup";
        add.innerText = "➕ 信用卡 (前往設定)";
        select.appendChild(add);
    }

    const couponSelect = document.getElementById('use-coupon');
    couponSelect.innerHTML = '<option value="none">不使用</option>';
    if(coupons.length > 0) {
        coupons.forEach((c, index) => {
            const opt = document.createElement('option');
            opt.value = index;
            opt.innerText = `🎫 ${c.name}`;
            couponSelect.appendChild(opt);
        });
    } else {
        const opt = document.createElement('option');
        opt.innerText = "無可用優惠券";
        opt.disabled = true;
        couponSelect.appendChild(opt);
    }

    document.getElementById('checkout-coin-bal').innerText = coins;
    document.getElementById('use-coins').value = 0;
    document.getElementById('use-coins').max = coins;

    updateCheckoutTotal();
    openModal('m-checkout');
}

function updateCheckoutTotal() {
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    let finalShip = subtotal >= 3000 ? 0 : shippingFee;
    
    const couponIdx = document.getElementById('use-coupon').value;
    if(couponIdx !== 'none') {
        const selectedCoupon = coupons[couponIdx];
        if(selectedCoupon && selectedCoupon.type === 'ship') finalShip = 0;
    }

    const coinInput = document.getElementById('use-coins');
    let useC = parseInt(coinInput.value) || 0;
    if(useC < 0) useC = 0;
    if(useC > coins) useC = coins;
    if(useC > subtotal) useC = subtotal;
    
    coinInput.value = useC;

    const total = subtotal + finalShip - useC;

    document.getElementById('bill-sub').innerText = subtotal;
    document.getElementById('bill-ship').innerText = finalShip;
    document.getElementById('display-ship-fee').innerText = finalShip;
    document.getElementById('display-ship-fee').style.color = finalShip === 0 ? 'var(--secondary)' : 'inherit';
    document.getElementById('bill-discount').innerText = useC;
    document.getElementById('bill-total').innerText = total;
}

function renderBill() {
    const method = document.getElementById('pay-method').value;
    if(method === 'card-setup') {
        closeModal('m-checkout');
        openModal('m-pay');
        document.getElementById('pay-method').value = 'cod';
        return;
    }
}

function submitOrder() {
    if(!document.getElementById('agree-policy').checked) return alert("請勾選同意隱私權政策");
    
    const total = document.getElementById('bill-total').innerText;
    const payMethod = document.getElementById('pay-method').value;
    const usedCoins = parseInt(document.getElementById('use-coins').value) || 0;
    const couponIdx = document.getElementById('use-coupon').value;

    if(payMethod === 'card-setup') return alert("請選擇有效的付款方式");
    const payText = payMethod === 'cod' ? "貨到付款" : "信用卡支付";

    const btn = document.querySelector('#m-checkout .btn-buy');
    btn.innerText = "處理中...";
    btn.disabled = true;

    setTimeout(() => {
        const date = new Date().toLocaleDateString();
        
        if(usedCoins > 0) {
            coins -= usedCoins;
            localStorage.setItem('N_COIN', coins);
            document.getElementById('coin-val').innerText = coins;
        }

        if(couponIdx !== 'none') {
            coupons.splice(couponIdx, 1);
            localStorage.setItem('N_COUPON', JSON.stringify(coupons));
        }

        cart.forEach(item => { 
            owned.push({ name: item.name, date: date, price: item.price, status: 'receive' }); 
        });
        localStorage.setItem('N_OWNED', JSON.stringify(owned));
        
        cart = []; 
        localStorage.setItem('N_CART', JSON.stringify(cart));
        renderCart(); renderOwned();

        alert(`🎉 訂單提交成功！\n金額：$${total}\n(已折抵 ${usedCoins} Nice幣)\n方式：${payText}`);
        
        closeModal('m-checkout');
        btn.innerText = "提交訂單";
        btn.disabled = false;
        navTo('me', document.querySelector('.nav-item:last-child'));
    }, 1000);
}

// --- 訂單列表 ---
function openOrderList(type) {
    let title = "";
    let content = "";
    if(type === 'ship') {
        title = "待發貨商品";
        content = "<p style='text-align:center; padding:20px; color:gray;'>目前沒有待發貨的商品<br>(系統已自動快速發貨)</p>";
    } else if (type === 'receive') {
        title = "待收貨商品";
        const list = owned.filter(i => !i.status || i.status === 'receive');
        if(list.length === 0) content = "<p style='text-align:center; color:gray;'>無待收貨商品</p>";
        else content = list.map(i => `<div class="order-row"><div>${i.name} <small style="color:gray;">${i.date}</small></div><div class="order-status status-receive">運送中</div><button onclick="confirmReceive('${i.name}')" style="border:1px solid #ddd; background:white; font-size:0.7em; padding:2px 5px; border-radius:4px;">確認收貨</button></div>`).join('');
    } else if (type === 'review') {
        title = "待評價商品";
        const list = owned.filter(i => i.status === 'done');
        if(list.length === 0) content = "<p style='text-align:center; color:gray;'>無待評價商品 (請先確認收貨)</p>";
        else content = list.map(i => `<div class="order-row"><div>${i.name}</div><button onclick="alert('評價功能開發中...')" style="border:1px solid var(--primary); color:var(--primary); background:white; font-size:0.7em; padding:2px 8px; border-radius:4px;">去評價</button></div>`).join('');
    }
    document.getElementById('order-title').innerText = title;
    document.getElementById('order-list-content').innerHTML = content;
    openModal('m-orders');
}

function confirmReceive(name) {
    const item = owned.find(i => i.name === name && i.status === 'receive');
    if(item) {
        item.status = 'done';
        localStorage.setItem('N_OWNED', JSON.stringify(owned));
        alert("已確認收貨！");
        openOrderList('receive');
    }
}

// --- 其他功能 (發文、簽到、設定) ---
function createPost() { 
    const txt = document.getElementById('post-input').value;
    const imgUrl = document.getElementById('post-img').value;
    const fileInput = document.getElementById('post-file');
    
    if(!txt) return alert("請輸入貼文內容");

    const finishPost = (imgSrc) => {
        const p = { id: Date.now(), user: user.name, text: txt, img: imgSrc, likes: 0, likedUsers: [] };
        posts.unshift(p);
        localStorage.setItem('N_POST', JSON.stringify(posts));
        document.getElementById('post-input').value = "";
        document.getElementById('post-img').value = "";
        fileInput.value = "";
        renderFeed();
    };

    if (fileInput.files && fileInput.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) { finishPost(e.target.result); };
        reader.readAsDataURL(fileInput.files[0]);
    } else {
        finishPost(imgUrl || null);
    }
}

function likePost(id) {
    const p = posts.find(item => item.id === id);
    if(p.likedUsers.includes(user.phone)) { p.likes--; p.likedUsers = p.likedUsers.filter(u=>u!==user.phone); } 
    else { p.likes++; p.likedUsers.push(user.phone); }
    localStorage.setItem('N_POST', JSON.stringify(posts));
    renderFeed();
}
function renderFeed() {
    document.getElementById('feed-list').innerHTML = posts.map(p => {
        const isL = p.likedUsers.includes(user?.phone);
        // 使用 onerror 處理圖片載入失敗
        return `<div class="card"><div style="padding:12px;font-weight:bold;color:var(--primary);">@${p.user}</div><div style="padding:0 15px 12px 15px;">${p.text}</div>${p.img?`<img src="${p.img}" class="post-img" onerror="this.style.display='none'">`:''}<div class="post-action"><span onclick="likePost(${p.id})" class="${isL?'liked':''}">${isL?'❤️':'🤍'} ${p.likes}</span></div></div>`;
    }).join('');
}
function renderOwned() { document.getElementById('owned-count').innerText = `${owned.length} >`; document.getElementById('owned-list-box').innerHTML = owned.map(p => `<div style="font-size:0.9em; padding:5px 0; border-bottom:1px dashed #eee;">📦 ${p.name} <small style="color:gray; float:right;">${p.date}</small></div>`).join('') || "尚無購入商品"; }
function addToWish(id) { const p = products.find(i => i.id === id); if(!wish.find(i => i.id === id)) { wish.push(p); localStorage.setItem('N_WISH', JSON.stringify(wish)); renderWish(); alert("已加入想要清單"); } }
function renderWish() { document.getElementById('wish-count').innerText = `${wish.length} >`; document.getElementById('wish-list-box').innerHTML = wish.map(p => `<div style="font-size:0.9em; padding:5px 0; border-bottom:1px dashed #eee; display:flex; justify-content:space-between;"><span>${p.name}</span><span style="color:var(--primary)" onclick="addToCart(${p.id})">加購物車</span></div>`).join('') || "目前沒有想要的商品"; }
function renderCards() { document.getElementById('card-list').innerHTML = cards.map((c, i) => { let d = typeof c === 'string' ? { number: c, expiry: 'N/A', cvv: '***' } : c; return `<div class="bank-card"><div style="display:flex; justify-content:space-between;"><small>NICE BANK</small><small>${d.expiry}</small></div><div style="margin:10px 0;font-size:1.2em;">**** **** **** ${d.number.slice(-4)}</div><div style="display:flex;gap:10px;justify-content:flex-end;"><button onclick="delCard(${i})" style="border:1px solid white;background:none;color:white;border-radius:4px;">刪除</button></div></div>`; }).join('') || "無卡片"; }
function saveCard() {
    const num = document.getElementById('new-card').value; const exp = document.getElementById('new-expiry').value; const cvv = document.getElementById('new-cvv').value;
    if(num.length < 16) return alert("卡號需為 16 碼");
    if(!/^\d{4}$/.test(exp)) return alert("期限格式錯誤 (MMYY)");
    const im = parseInt(exp.substring(0, 2)), iy = parseInt(exp.substring(2, 4)), now = new Date(), cy = now.getFullYear() % 100, cm = now.getMonth() + 1;
    if (im < 1 || im > 12) return alert("月份錯誤");
    if (iy < cy || (iy === cy && im < cm)) return alert("卡片已過期");
    if(!/^\d{3}$/.test(cvv)) return alert("安全碼需為 3 碼");
    cards.push({number:num, expiry:exp, cvv:cvv}); localStorage.setItem('N_CARD', JSON.stringify(cards)); renderCards();
}
function delCard(i) { cards.splice(i,1); localStorage.setItem('N_CARD', JSON.stringify(cards)); renderCards(); }

function navTo(page, el) {
    document.querySelectorAll('section').forEach(s => s.classList.remove('active'));
    document.getElementById('page-' + page).classList.add('active');
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    el.classList.add('active');
    document.getElementById('header-label').innerText = el.innerText.trim();
    document.getElementById('search-bar-ui').style.display = (page === 'shop') ? 'block' : 'none';
    if(page === 'shop') { document.getElementById('search-history-box').style.display = searchHistory.length ? 'block' : 'none'; }
    if(page === 'cart') renderCart();
}

function toggleSidebar() { document.getElementById('sidebar').classList.toggle('active'); document.getElementById('mask').style.display = document.getElementById('sidebar').classList.contains('active') ? 'block' : 'none'; }
function openModal(id) { 
    document.getElementById(id).classList.add('active'); 
    if(id==='m-pay') renderCards(); 
    toggleSidebar(); 
    document.getElementById('sidebar').classList.remove('active');
    document.getElementById('mask').style.display = 'none';
}
function closeModal(id) { document.getElementById(id).classList.remove('active'); }
function toggleList(id) { const el = document.getElementById(id); el.style.display = el.style.display === 'none' ? 'block' : 'none'; }

function checkSignStatus() {
    const today = new Date().toDateString();
    const lastSign = localStorage.getItem('N_LAST_SIGN');
    const btn = document.getElementById('sign-btn');
    if (lastSign === today) {
        btn.innerText = "今日已簽";
        btn.style.background = "#ddd";
        btn.style.color = "#888";
        btn.disabled = true;
    } else {
        btn.innerText = "簽到";
        btn.style.background = "white";
        btn.style.color = "var(--primary)";
        btn.disabled = false;
    }
}

function sign() { 
    const today = new Date().toDateString();
    coins += 10; 
    localStorage.setItem('N_COIN', coins); 
    localStorage.setItem('N_LAST_SIGN', today); 
    document.getElementById('coin-val').innerText = coins; 
    checkSignStatus(); 
    alert("簽到成功！獲得 10 Nice幣");
}

function realNameVerify() { 
    const n = prompt("輸入真實姓名"); const id = prompt("輸入身分證"); 
    if(!n || !id) return;
    if(!/^[\u4e00-\u9fa5·]+$/.test(n)) return alert("姓名格式錯誤");
    if(!/^[A-Z]\d{9}$/i.test(id)) return alert("身分證格式錯誤"); 
    user.isAuth = true; alert("認證成功"); 
}
function updateCharCount(el) { document.getElementById('char-count').innerText = el.value.length; }
function submitReport() { const type = document.getElementById('report-type').value; const text = document.getElementById('report-text').value; if(!text.trim()) return alert("請填寫詳細說明"); alert(`投訴已送出！\n類型：${type}\n內容：${text}`); closeModal('m-report'); }
function submitFeed() { if(!document.getElementById('feed-content').value.trim()) return alert("內容不能為空"); alert("提交成功"); closeModal('m-feed'); }

// 照片檢視器
function openPhoto(src) {
    document.getElementById('viewer-img').src = src;
    document.getElementById('photo-viewer').classList.add('active');
}
function closePhoto() {
    document.getElementById('photo-viewer').classList.remove('active');
}