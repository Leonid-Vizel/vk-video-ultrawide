const fieldset = document.getElementById("modes");
const errorMessage = document.getElementById("error");
const modeInputs = new Map();

for (const mode of viewingModes) {
  const label = document.createElement("label");
  const input = document.createElement("input");
  const text = document.createElement("span");
  const title = document.createElement("strong");
  const description = document.createElement("small");

  input.type = "radio";
  input.name = "mode";
  input.value = mode.id;
  title.textContent = mode.label;
  description.textContent = mode.description;
  text.append(title, description);
  label.append(input, text);
  fieldset.append(label);
  modeInputs.set(mode.id, input);
}

let savedMode = defaultMode;

chrome.storage.local.get("mode").then(({ mode }) => {
  savedMode = normalizeMode(mode);
}).catch(() => {
  errorMessage.textContent = "Не удалось прочитать сохранённый режим.";
  errorMessage.hidden = false;
}).finally(() => {
  modeInputs.get(savedMode).checked = true;
  fieldset.disabled = false;
});

fieldset.addEventListener("change", async (event) => {
  const mode = event.target.value;
  fieldset.disabled = true;
  errorMessage.hidden = true;
  try {
    await chrome.storage.local.set({ mode });
    savedMode = mode;
  } catch {
    modeInputs.get(savedMode).checked = true;
    errorMessage.textContent = "Не удалось сохранить режим.";
    errorMessage.hidden = false;
  } finally {
    fieldset.disabled = false;
  }
});
