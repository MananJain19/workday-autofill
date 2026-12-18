import { DEFAULT_DATA } from "../data/default-profiles.js";

const STORAGE_KEY = "wd_autofill_store_v4";

export const provider = {
  async loadStore() {
    const res = await chrome.storage.local.get(STORAGE_KEY);
    if (!res[STORAGE_KEY]) {
      await chrome.storage.local.set({ [STORAGE_KEY]: DEFAULT_DATA });
      return DEFAULT_DATA;
    }
    return res[STORAGE_KEY];
  },

  async saveStore(data) {
    await chrome.storage.local.set({ [STORAGE_KEY]: data });
  },

  async listProfiles() {
    const store = await this.loadStore();
    return {
      activeProfileId: store.activeProfileId,
      profiles: Object.entries(store.profiles).map(([id, p]) => ({
        id,
        label: p.label
      }))
    };
  },

  async setActiveProfile(profileId) {
    const store = await this.loadStore();
    if (store.profiles[profileId]) {
      store.activeProfileId = profileId;
      await this.saveStore(store);
    }
    return store.activeProfileId;
  },

  async getMergedProfile(profileId) {
    const store = await this.loadStore();
    const id = profileId || store.activeProfileId;
    const roleProfile = store.profiles[id] || Object.values(store.profiles)[0];
    return {
      profileId: id,
      ...store.base,
      ...roleProfile
    };
  }
};