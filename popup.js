"use strict";

const DEFAULTS = { enabled: true, autoConvert: true, maxSuggestions: 8 };
const enabledToggle = document.getElementById("enabledToggle");
const autoToggle = document.getElementById("autoToggle");
const statusText = document.getElementById("statusText");

function setToggle(button, value) {
  button.setAttribute("aria-checked", value ? "true" : "false");
}

function updateUI(settings) {
  setToggle(enabledToggle, settings.enabled);
  setToggle(autoToggle, settings.autoConvert);
  statusText.textContent = settings.enabled ? "GafiEmoji está ativo" : "GafiEmoji está pausado";
  document.querySelector(".status-dot").style.background = settings.enabled ? "#53d69a" : "#8a8f9e";
}

async function loadSettings() {
  const stored = await chrome.storage.local.get(DEFAULTS);
  const settings = { ...DEFAULTS, ...stored };
  updateUI(settings);
  return settings;
}

async function changeSetting(key, button) {
  button.disabled = true;
  try {
    const current = await chrome.storage.local.get(DEFAULTS);
    const nextValue = !current[key];
    await chrome.storage.local.set({ [key]: nextValue });
    updateUI({ ...DEFAULTS, ...current, [key]: nextValue });
  } catch (error) {
    statusText.textContent = "Não foi possível guardar a definição";
    console.error("GafiEmoji settings:", error);
  } finally {
    button.disabled = false;
  }
}

enabledToggle.addEventListener("click", () => changeSetting("enabled", enabledToggle));
autoToggle.addEventListener("click", () => changeSetting("autoConvert", autoToggle));

loadSettings().catch((error) => {
  statusText.textContent = "Erro ao carregar definições";
  console.error("GafiEmoji startup:", error);
});