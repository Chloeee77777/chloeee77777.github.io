const languageButton = document.querySelector("#language");
const translatable = Array.from(document.querySelectorAll("[data-zh], [data-zh-label], [data-zh-alt]"), element => ({
  element,
  text: element.textContent,
  label: element.getAttribute("aria-label"),
  alt: element.getAttribute("alt"),
  lang: element.getAttribute("lang")
}));

let language = new URLSearchParams(location.search).get("lang") === "zh" ? "zh" : "en";

function translate() {
  const chinese = language === "zh";
  document.documentElement.lang = chinese ? "zh-Hans" : "en";
  document.title = "Xinyue Yang";
  for (const { element, text, label, alt, lang } of translatable) {
    const { zh, zhLabel, zhAlt, altLang } = element.dataset;
    if (zh) element.textContent = chinese ? zh : text;
    if (zhLabel) element.setAttribute("aria-label", chinese ? zhLabel : label);
    if (zhAlt) element.alt = chinese ? zhAlt : alt;
    if (altLang) element.lang = chinese ? altLang : lang;
  }
  languageButton.textContent = chinese ? "English" : "中文";
  languageButton.lang = chinese ? "en" : "zh-Hans";
}

const canvas = document.querySelector("#scan");
const context = canvas.getContext("2d");
const preview = document.querySelector("#scan-preview");
const controls = document.querySelector("#viewer-controls");
const slider = document.querySelector("#slice");
const readout = document.querySelector("#slice-number");
const modeButtons = Array.from(document.querySelectorAll("[data-mode]"));
const modeLabels = {
  ct: ["Abdominal CT", "腹部 CT"],
  reference: ["Abdominal CT with reference annotation", "叠加参考标注的腹部 CT"],
  prediction: ["Abdominal CT with SAM3D prediction", "叠加 SAM3D 预测的腹部 CT"]
};
let mode = "prediction";
const layers = new Map();
const tileSize = canvas.width;
const columns = 6;

function updateSlice() {
  const value = Number(slider.value);
  const total = slider.max;
  const chinese = language === "zh";
  readout.value = String(value).padStart(2, "0") + " / " + total;
  slider.setAttribute("aria-valuetext", chinese ? "第 " + value + " 张，共 " + total + " 张" : "Slice " + value + " of " + total);
  canvas.setAttribute("aria-label", modeLabels[mode][chinese ? 1 : 0]);
  const layer = layers.get(mode);
  if (!layer) return;
  const index = value - 1;
  const x = (index % columns) * tileSize;
  const y = Math.floor(index / columns) * tileSize;
  context.drawImage(layer, x, y, tileSize, tileSize, 0, 0, tileSize, tileSize);
}

languageButton.addEventListener("click", () => {
  language = language === "en" ? "zh" : "en";
  const url = new URL(location.href);
  if (language === "zh") url.searchParams.set("lang", "zh");
  else url.searchParams.delete("lang");
  history.replaceState(null, "", url);
  translate();
  updateSlice();
});
languageButton.hidden = false;
translate();

const viewer = document.querySelector("#slice-explorer");

function loadViewer() {
  if (!viewer.open || !context) return;
  viewer.removeEventListener("toggle", loadViewer);
  slider.addEventListener("input", updateSlice);
  for (const button of modeButtons) {
    button.disabled = true;
    button.addEventListener("click", () => {
      mode = button.dataset.mode;
      for (const option of modeButtons) option.setAttribute("aria-pressed", String(option === button));
      updateSlice();
    });
    const key = button.dataset.mode;
    const image = new Image();
    image.addEventListener("load", () => {
      layers.set(key, image);
      button.disabled = false;
      if (key === "prediction") {
        updateSlice();
        preview.hidden = true;
        canvas.hidden = false;
        controls.hidden = false;
      }
    }, { once: true });
    image.src = "assets/" + key + ".webp";
  }
}

viewer.addEventListener("toggle", loadViewer);
if (location.hash === "#slice-explorer") viewer.open = true;
loadViewer();
