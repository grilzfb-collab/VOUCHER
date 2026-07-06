document.addEventListener('DOMContentLoaded', () => {
    // Tab Navigation Logic
    const navItems = document.querySelectorAll('.nav-item');
    const views = document.querySelectorAll('.view');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            // Remove active class from all navs and views
            navItems.forEach(nav => nav.classList.remove('active'));
            views.forEach(view => view.classList.remove('active'));
            views.forEach(view => view.classList.add('hidden'));

            // Add active class to clicked nav
            item.classList.add('active');
            
            // Show corresponding view
            const targetId = item.getAttribute('data-target');
            const targetView = document.getElementById(targetId);
            targetView.classList.remove('hidden');
            targetView.classList.add('active');

            // Refresh data if Admin tab is clicked
            if(targetId === 'view-admin') {
                updateAdminDashboard();
            }
            // Refresh data if Merchant tab is clicked
            if(targetId === 'view-merchant') {
                updateMerchantStats();
            }
        });
    });

    // --- State & Local Storage Management ---
    const STORAGE_KEY = 'naikin_rasa_vouchers';
    
    // Structure: { "NR-12345": { used: true, timestamp: "2026-07-06T..." }, ... }
    function getVouchers() {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : {};
    }

    function saveVouchers(vouchers) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(vouchers));
    }

    function generateRandomCode() {
        return 'NR-' + Math.floor(10000 + Math.random() * 90000);
    }

    // --- Customer Logic ---
    const btnClaim = document.getElementById('btn-claim');
    const claimSection = document.getElementById('claim-section');
    const voucherDisplay = document.getElementById('voucher-display');
    const displayVoucherCode = document.getElementById('display-voucher-code');
    const qrImage = document.getElementById('qr-image');

    btnClaim.addEventListener('click', () => {
        // Generate new code
        const code = generateRandomCode();
        
        // Save to DB (marked as unused)
        const vouchers = getVouchers();
        vouchers[code] = { used: false, timestamp: null };
        saveVouchers(vouchers);

        // Update UI
        displayVoucherCode.textContent = code;
        // Generate QR code using external API
        qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${code}`;
        
        // Hide claim button, show voucher
        claimSection.classList.add('hidden');
        voucherDisplay.classList.remove('hidden');
    });

    // --- Merchant Logic ---
    const btnRedeem = document.getElementById('btn-redeem');
    const inputCode = document.getElementById('input-merchant-code');
    const merchantMessage = document.getElementById('merchant-message');
    const merchantTodayCount = document.getElementById('merchant-today-count');
    const merchantTodayMoney = document.getElementById('merchant-today-money');
    const PAYOUT_PER_VOUCHER = 10000;

    function showMessage(msg, isError) {
        merchantMessage.textContent = msg;
        merchantMessage.classList.remove('hidden', 'success', 'error');
        merchantMessage.classList.add(isError ? 'error' : 'success');
        
        setTimeout(() => {
            merchantMessage.classList.add('hidden');
        }, 3000);
    }

    function updateMerchantStats() {
        const vouchers = getVouchers();
        let usedCount = 0;
        
        for (const code in vouchers) {
            if (vouchers[code].used) {
                usedCount++;
            }
        }
        
        merchantTodayCount.textContent = usedCount;
        merchantTodayMoney.textContent = 'Rp' + (usedCount * PAYOUT_PER_VOUCHER).toLocaleString('id-ID');
    }

    btnRedeem.addEventListener('click', () => {
        const code = inputCode.value.trim().toUpperCase();
        if(!code) {
            showMessage("Masukkan kode voucher!", true);
            return;
        }

        const vouchers = getVouchers();
        
        if (!vouchers[code]) {
            showMessage("Voucher tidak valid / tidak ditemukan!", true);
            return;
        }

        if (vouchers[code].used) {
            showMessage("Voucher ini SUDAH DIGUNAKAN!", true);
            return;
        }

        // Redeem successful
        vouchers[code].used = true;
        const now = new Date();
        vouchers[code].timestamp = now.toISOString();
        saveVouchers(vouchers);

        showMessage("✅ Berhasil! Voucher Valid.", false);
        inputCode.value = "";
        
        updateMerchantStats();
    });

    // --- Admin Logic ---
    const adminTotalRedeemed = document.getElementById('admin-total-redeemed');
    const adminTotalPayout = document.getElementById('admin-total-payout');
    const adminHistoryList = document.getElementById('admin-history-list');
    const btnResetData = document.getElementById('btn-reset-data');

    function updateAdminDashboard() {
        const vouchers = getVouchers();
        let usedCount = 0;
        let historyHTML = '';
        
        // Sort by timestamp descending
        const historyArray = [];
        
        for (const code in vouchers) {
            if (vouchers[code].used) {
                usedCount++;
                historyArray.push({
                    code: code,
                    time: new Date(vouchers[code].timestamp)
                });
            }
        }
        
        historyArray.sort((a, b) => b.time - a.time);

        if(historyArray.length === 0) {
            historyHTML = '<li class="empty-state">Belum ada voucher yang diredeem.</li>';
        } else {
            historyArray.forEach(item => {
                const timeStr = item.time.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
                const dateStr = item.time.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
                historyHTML += `
                    <li>
                        <span class="code">${item.code}</span>
                        <span class="time">${dateStr}, ${timeStr}</span>
                    </li>
                `;
            });
        }

        adminTotalRedeemed.textContent = usedCount;
        adminTotalPayout.textContent = 'Rp' + (usedCount * PAYOUT_PER_VOUCHER).toLocaleString('id-ID');
        adminHistoryList.innerHTML = historyHTML;
    }

    btnResetData.addEventListener('click', () => {
        if(confirm("Yakin ingin mereset semua data voucher?")) {
            localStorage.removeItem(STORAGE_KEY);
            updateAdminDashboard();
            updateMerchantStats();
            alert("Data berhasil direset.");
        }
    });

    // Initialize stats
    updateMerchantStats();
    updateAdminDashboard();
});
