"use strict";

const slider = document.querySelector("#kappa");
const value = document.querySelector("#kappa-value");
const rates = document.querySelector("#growth-rates");
const presets = [...document.querySelectorAll("[data-kappa]")];

function largestEigenvalue(mode, kappa) {
  const q = mode ** 2;
  const d = 0.05;
  const a = -1 - (d + kappa) * q;
  const b = -0.25 - kappa * q;
  const c = -2;
  const e = -1 - d * q;
  return (a + e + Math.sqrt((a - e) ** 2 + 4 * b * c)) / 2;
}

function renderModes() {
  const kappa = slider.valueAsNumber;
  value.value = slider.value;
  for (const button of presets) {
    button.setAttribute("aria-pressed", Number(button.dataset.kappa) === kappa);
  }
  const rows = [1, 2, 3, 4].map((mode) => {
    const rate = largestEigenvalue(mode, kappa);
    const rounded = Math.abs(rate) < 1e-12 ? 0 : rate;
    const state = rounded > 0 ? "成長" : rounded < 0 ? "減衰" : "臨界";
    const row = document.createElement("tr");
    row.dataset.state = rounded > 0 ? "growing" : "";
    const heading = document.createElement("th");
    heading.scope = "row";
    heading.textContent = `第${mode}`;
    row.append(heading);
    for (const text of [rounded.toFixed(6).replace("-", "−"), state]) {
      row.insertCell().textContent = text;
    }
    return row;
  });
  rates.replaceChildren(...rows);
}

slider.addEventListener("input", renderModes);
for (const button of presets) {
  button.addEventListener("click", () => {
    slider.value = button.dataset.kappa;
    renderModes();
  });
}
renderModes();
document.querySelector(".explorer").hidden = false;
