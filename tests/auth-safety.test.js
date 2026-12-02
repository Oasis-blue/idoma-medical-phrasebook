"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadDb({ live = false, savedSession = null, legacyLocalSession = null } = {}) {
  const store = new Map();
  const sessionStore = new Map();
  if (savedSession) sessionStore.set("idoma_pb_session_v1", JSON.stringify(savedSession));
  if (legacyLocalSession) store.set("idoma_pb_session_v1", JSON.stringify(legacyLocalSession));
  const localStorage = {
    getItem: key => store.has(key) ? store.get(key) : null,
    setItem: (key, value) => store.set(key, value),
    removeItem: key => store.delete(key)
  };
  const sessionStorage = {
    getItem: key => sessionStore.has(key) ? sessionStore.get(key) : null,
    setItem: (key, value) => sessionStore.set(key, value),
    removeItem: key => sessionStore.delete(key)
  };
  const window = {
    APP_CONFIG: live ? { SUPABASE_URL: "https://example.supabase.co", SUPABASE_ANON_KEY: "public-test-key" } : {},
    supabase: live ? { createClient: () => ({ rpc: async () => ({ data: [], error: null }) }) } : undefined
  };
  const context = { window, localStorage, sessionStorage, console, fetch: async () => ({ ok: true, json: async () => [] }), Promise, Date, Math, JSON, Blob, FileReader: function () {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../js/db.js"), "utf8"), context);
  return { db: window.PhraseDB, store, sessionStore };
}

test("offline/demo mode cannot authenticate contributors or administrators", async () => {
  const { db } = loadDb();
  db.initClient();
  await assert.rejects(db.loginWithCode("any-code"), /requires the connected Phrasebook database/);
});

test("a browser-stored contributor session is not restored without a live database", () => {
  const { db, store, sessionStore } = loadDb({ savedSession: { id: "local-admin", is_admin: true, access_code: "old-session-code" }, legacyLocalSession: { id: "old-admin", is_admin: true, access_code: "old-local-code" } });
  db.initClient();
  assert.equal(db.getSavedSession(), null);
  assert.equal(store.has("idoma_pb_session_v1"), false);
  assert.equal(sessionStore.has("idoma_pb_session_v1"), false);
});

test("live sign-in delegates access-code verification to the Supabase RPC", async () => {
  let received = null;
  const localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
  const sessionStore = new Map();
  const sessionStorage = { getItem: key => sessionStore.get(key) || null, setItem: (key, value) => sessionStore.set(key, value), removeItem: key => sessionStore.delete(key) };
  const window = {
    APP_CONFIG: { SUPABASE_URL: "https://example.supabase.co", SUPABASE_ANON_KEY: "public-test-key" },
    supabase: { createClient: () => ({ rpc: async (name, args) => {
      received = { name, args };
      return { data: [{ id: "verified-id", full_name: "Verified contributor", role_title: "Reviewer", is_admin: false, daily_submission_limit: 50, daily_audio_limit: 50 }], error: null };
    } }) }
  };
  const context = { window, localStorage, sessionStorage, console, fetch: async () => ({ ok: true, json: async () => [] }), Promise, Date, Math, JSON, Blob, FileReader: function () {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../js/db.js"), "utf8"), context);
  window.PhraseDB.initClient();
  const session = await window.PhraseDB.loginWithCode("server-verified-code");
  assert.equal(received.name, "verify_contributor_code");
  assert.equal(received.args.p_code, "server-verified-code");
  assert.equal(session.id, "verified-id");
  assert.equal(JSON.parse(sessionStore.get("idoma_pb_session_v1")).access_code, "server-verified-code");
});
