let isRunning = false;
let shouldStop = false;

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'startUnfollow') {
        startUnfollow();
    } else if (request.action === 'stopUnfollow') {
        shouldStop = true;
        isRunning = false;
    }
    sendResponse({ success: true });
});

async function startUnfollow() {
    if (isRunning) return;

    isRunning = true;
    shouldStop = false;

    try {
        // Scroll untuk load semua halaman
        await scrollToLoadAll();

        // Dapatkan semua tombol "Mengikuti"
        const buttons = getAllFollowButtons();

        if (buttons.length === 0) {
            chrome.runtime.sendMessage({
                action: 'error',
                message: 'Tidak menemukan halaman yang diikuti. Pastikan Anda sudah membuka halaman "Pages you like"'
            });
            isRunning = false;
            return;
        }

        chrome.runtime.sendMessage({
            action: 'started',
            total: buttons.length
        });

        // Proses unfollow satu per satu
        for (let i = 0; i < buttons.length && !shouldStop; i++) {
            chrome.runtime.sendMessage({
                action: 'progress',
                current: i + 1,
                total: buttons.length
            });

            await unfollowPage(buttons[i]);

            // Delay random 2-4 detik untuk menghindari deteksi
            await delay(2500 + Math.random() * 2000);
        }

        if (!shouldStop) {
            chrome.runtime.sendMessage({
                action: 'complete',
                count: buttons.length
            });
        }

    } catch (error) {
        chrome.runtime.sendMessage({
            action: 'error',
            message: error.message
        });
    }

    isRunning = false;
}

async function scrollToLoadAll() {
    let previousHeight = 0;
    let scrollCount = 0;
    const maxScrolls = 50; // Maksimal scroll

    while (scrollCount < maxScrolls) {
        window.scrollTo(0, document.body.scrollHeight);
        await delay(2500);

        const currentHeight = document.body.scrollHeight;

        if (currentHeight === previousHeight) {
            break;
        }

        previousHeight = currentHeight;
        scrollCount++;
    }
}

function getAllFollowButtons() {
    const buttons = [];

    // Cari semua elemen dengan teks "Mengikuti"
    const allElements = document.querySelectorAll('div[role="button"], button, a[role="button"], span[role="button"]');

    allElements.forEach(el => {
        const text = el.innerText || el.textContent || '';
        const ariaLabel = el.getAttribute('aria-label') || '';

        // Cek apakah ini tombol "Mengikuti" (yang sedang di-follow)
        if (text.trim() === 'Mengikuti' || ariaLabel === 'Mengikuti') {
            buttons.push(el);
        }
    });

    // Hapus duplikat (kadang satu halaman punya multiple element)
    const uniqueButtons = [];
    const seen = new Set();

    for (const btn of buttons) {
        // Gunakan parent element sebagai identifier unik
        const parent = btn.closest('[role="article"], [data-pageid], .x1yztbdb, .x1n2onr6');
        if (parent && !seen.has(parent)) {
            seen.add(parent);
            uniqueButtons.push(btn);
        } else if (!parent) {
            uniqueButtons.push(btn);
        }
    }

    return uniqueButtons;
}

async function unfollowPage(button) {
    try {
        // Klik tombol "Mengikuti"
        button.click();
        await delay(1000);

        // Cari tombol konfirmasi "Berhenti Mengikuti" atau "Unlike"
        const confirmSelectors = [
            'div[role="button"]:contains("Berhenti Mengikuti")',
            'div[role="button"]:contains("Hapus Suka")',
            'div[role="button"]:contains("Unlike")',
            'button:contains("Berhenti Mengikuti")',
            'button:contains("Hapus Suka")',
            '[aria-label*="Berhenti Mengikuti"]',
            '[aria-label*="Hapus Suka"]',
            'div[role="menuitem"]:contains("Berhenti Mengikuti")'
        ];

        // Tunggu sebentar sampai menu popup muncul
        await delay(500);

        // Cari semua kemungkinan tombol konfirmasi
        const allElements = document.querySelectorAll('div[role="button"], button, div[role="menuitem"]');

        for (const el of allElements) {
            const text = el.innerText || el.textContent || '';
            const aria = el.getAttribute('aria-label') || '';

            if (text === 'Berhenti Mengikuti' ||
                text === 'Hapus Suka' ||
                text === 'Unlike' ||
                aria.includes('Berhenti Mengikuti') ||
                aria.includes('Hapus Suka')) {
                el.click();
                await delay(500);
                break;
            }
        }

    } catch (error) {
        console.log('Error unfollowing page:', error);
    }
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

const observer = new MutationObserver((mutations) => {
});

observer.observe(document.body, {
    childList: true,
    subtree: true
});