// Background service worker for the extension
chrome.runtime.onInstalled.addListener(() => {
    console.log('Facebook Unfollow Bot installed');
});

// Optional: Handle tab updates
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.status === 'complete' && tab.url.includes('facebook.com/pages')) {
        console.log('Facebook pages page loaded');
    }
});