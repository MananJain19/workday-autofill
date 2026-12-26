
import { DEFAULT_DATA } from "../data/default-profiles.js";

const STORAGE_KEY = "wd_autofill_store_v4";

function migrateEducation(education, defaultEducation) {
  if (!Array.isArray(education)) return education;

  return education.map((item, index) => {
    const updated = { ...item };
    const defaultItem =
      defaultEducation?.[index] || defaultEducation?.[0];

    if (defaultItem?.schoolFallbacks?.length) {
      const oldSchools = updated.schoolFallbacks || [];

      if (
        JSON.stringify(oldSchools) !==
        JSON.stringify(defaultItem.schoolFallbacks)
      ) {
        updated.schoolFallbacks = [...defaultItem.schoolFallbacks];
      }
    }

    if (defaultItem?.fieldOfStudyFallbacks?.length) {
      const oldFields = updated.fieldOfStudyFallbacks || [];

      if (
        JSON.stringify(oldFields) !==
        JSON.stringify(defaultItem.fieldOfStudyFallbacks)
      ) {
        updated.fieldOfStudyFallbacks = [
          ...defaultItem.fieldOfStudyFallbacks
        ];
      }
    }

    return updated;
  });
}

export const provider = {
  async loadStore() {
    const res = await chrome.storage.local.get(STORAGE_KEY);

    if (!res[STORAGE_KEY]) {
      await chrome.storage.local.set({
        [STORAGE_KEY]: DEFAULT_DATA
      });

      return DEFAULT_DATA;
    }

    const store = res[STORAGE_KEY];
    let changed = false;

    // Migrate shared education details.
    if (store.base?.education) {
      const migrated = migrateEducation(
        store.base.education,
        DEFAULT_DATA.base.education
      );

      if (
        JSON.stringify(migrated) !==
        JSON.stringify(store.base.education)
      ) {
        store.base.education = migrated;
        changed = true;
      }
    }

    // Migrate role-specific education details too.
    if (store.profiles) {
      for (const profile of Object.values(store.profiles)) {
        if (profile?.education) {
          const migrated = migrateEducation(
            profile.education,
            DEFAULT_DATA.base.education
          );

          if (
            JSON.stringify(migrated) !==
            JSON.stringify(profile.education)
          ) {
            profile.education = migrated;
            changed = true;
          }
        }
      }
    }

    // Make portfolio URL available as websiteUrl.
    if (store.base?.personal) {
      const personal = store.base.personal;

      if (!personal.websiteUrl && personal.portfolioUrl) {
        personal.websiteUrl = personal.portfolioUrl;
        changed = true;
      }
    }

    if (changed) {
      await this.saveStore(store);
    }

    return store;
  },

  async saveStore(data) {
    await chrome.storage.local.set({
      [STORAGE_KEY]: data
    });
  },

  async listProfiles() {
    const store = await this.loadStore();

    return {
      activeProfileId: store.activeProfileId,
      profiles: Object.entries(store.profiles).map(
        ([id, profile]) => ({
          id,
          label: profile.label
        })
      )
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
    const roleProfile =
      store.profiles[id] || Object.values(store.profiles)[0];

    const merged = {
      profileId: id,
      ...store.base,
      ...roleProfile
    };

    merged.personal = {
      ...store.base?.personal,
      ...roleProfile?.personal,
      websiteUrl:
        roleProfile?.personal?.websiteUrl ||
        store.base?.personal?.websiteUrl ||
        roleProfile?.personal?.portfolioUrl ||
        store.base?.personal?.portfolioUrl ||
        ""
    };

    return merged;
  }
};
