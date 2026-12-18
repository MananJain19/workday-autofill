import { provider } from "./provider.js";

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  (async () => {
    try {
      switch (message.type) {
        case "LIST_PROFILES":
          sendResponse({ ok: true, data: await provider.listProfiles() });
          break;
        case "SET_ACTIVE_PROFILE":
          sendResponse({
            ok: true,
            data: await provider.setActiveProfile(message.profileId)
          });
          break;
        case "GET_PROFILE":
          sendResponse({
            ok: true,
            data: await provider.getMergedProfile(message.profileId)
          });
          break;
        default:
          sendResponse({ ok: false, error: `Unknown action: ${message.type}` });
      }
    } catch (err) {
      sendResponse({ ok: false, error: err.message });
    }
  })();

  return true; // Keeps message channel open for async sendResponse
});