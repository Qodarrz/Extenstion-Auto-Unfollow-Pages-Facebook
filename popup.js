document.addEventListener('DOMContentLoaded', () => {
    const startBtn = document.getElementById('startBtn');
    const stopBtn = document.getElementById('stopBtn');
    const statusDiv = document.getElementById('status');
    const progressDiv = document.getElementById('progress');
    const progressBar = document.getElementById('progress-bar');
    const counterDiv = document.getElementById('counter');

    let isRunning = false;

    // Update status
    function setStatus(message, type = 'info') {
        statusDiv.textContent = message;
        statusDiv.className = `status ${type}`;
    }

    // Update progress
    function updateProgress(current, total) {
        if (total > 0) {
            const percent = (current / total) * 100;
            progressBar.style.width = `${percent}%`;
            counterDiv.textContent = `Progress: ${current} dari ${total} halaman`;
        }
    }

    // Listen for messages from content script
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
        if (request.action === 'progress') {
            updateProgress(request.current, request.total);
        } else if (request.action === 'complete') {
            isRunning = false;
            setStatus(`✅ Selesai! Berhasil unfollow ${request.count} halaman`, 'success');
            startBtn.disabled = false;
            stopBtn.disabled = true;
            progressDiv.style.display = 'none';
            counterDiv.style.display = 'none';
        } else if (request.action === 'error') {
            isRunning = false;
            setStatus(`❌ Error: ${request.message}`, 'error');
            startBtn.disabled = false;
            stopBtn.disabled = true;
            progressDiv.style.display = 'none';
            counterDiv.style.display = 'none';
        } else if (request.action === 'started') {
            setStatus(`🔄 Sedang memproses...`, 'info');
            progressDiv.style.display = 'block';
            counterDiv.style.display = 'block';
        }
    });

    // Start bot
    startBtn.addEventListener('click', async () => {
        if (isRunning) return;

        isRunning = true;
        startBtn.disabled = true;
        stopBtn.disabled = false;
        setStatus('🔍 Mendeteksi halaman yang diikuti...', 'info');
        progressDiv.style.display = 'block';
        counterDiv.style.display = 'block';

        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

            // Check if on Facebook pages page
            if (!tab.url.includes('facebook.com/pages')) {
                setStatus('⚠️ Buka halaman "Pages you like" terlebih dahulu!', 'error');
                isRunning = false;
                startBtn.disabled = false;
                stopBtn.disabled = true;
                progressDiv.style.display = 'none';
                counterDiv.style.display = 'none';
                return;
            }

            // Execute content script
            await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                files: ['content.js']
            });

            // Send start message to content script
            chrome.tabs.sendMessage(tab.id, { action: 'startUnfollow' });

        } catch (error) {
            setStatus(`Error: ${error.message}`, 'error');
            isRunning = false;
            startBtn.disabled = false;
            stopBtn.disabled = true;
            progressDiv.style.display = 'none';
            counterDiv.style.display = 'none';
        }
    });

    // Stop bot
    stopBtn.addEventListener('click', async () => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        chrome.tabs.sendMessage(tab.id, { action: 'stopUnfollow' });
        isRunning = false;
        setStatus('⏹️ Bot dihentikan', 'info');
        startBtn.disabled = false;
        stopBtn.disabled = true;
        progressDiv.style.display = 'none';
        counterDiv.style.display = 'none';
    });
});