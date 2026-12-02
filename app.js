"use strict";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
const draftKey = "taller-skills-draft-v1";
const scaffold = sections.map(({ title }) => "## " + title).join("\n\n");
const blankAnswers = () => Array(questions.length).fill(null);
const state = {
  name: "", description: "", task: "", example: "", answers: blankAnswers(),
  markdown: scaffold, mode: "visual"
};
const folders = {
  references: "Documentación que el asistente puede consultar, como guías, políticas, glosarios o ejemplos.",
  assets: "Materiales que se reutilizan en la entrega, como plantillas, imágenes o archivos de muestra.",
  scripts: "Código que acompaña al procedimiento, como un script de validación o una conversión de datos."
};
const uploads = new Map();
const nameField = $("#skill-name");
const descriptionField = $("#description");
const taskField = $("#task");
const source = $("#source-editor");
const rich = $("#rich-editor");

const turndown = new TurndownService({
  headingStyle: "atx", bulletListMarker: "-", codeBlockStyle: "fenced", strongDelimiter: "**",
  emDelimiter: "*"
});
turndown.use(turndownPluginGfm.gfm);

function setSaveStatus(failed) {
  const status = $("#save-state");
  status.toggleAttribute("data-error", failed);
  status.lastChild.textContent = failed
    ? " El guardado local no está disponible"
    : " Borrador guardado en este navegador";
}

try {
  const draft = JSON.parse(localStorage.getItem(draftKey));
  if (draft) Object.assign(state, draft);
} catch {
  setSaveStatus(true);
}

function saveDraft() {
  try {
    localStorage.setItem(draftKey, JSON.stringify(state));
    setSaveStatus(false);
  } catch {
    setSaveStatus(true);
  }
}

let noticeTimeout;
function notice(message) {
  const element = $("#notice");
  clearTimeout(noticeTimeout);
  element.textContent = message;
  element.hidden = false;
  noticeTimeout = setTimeout(() => { element.hidden = true; }, 6500);
}

const defaultNameHelp = "Hasta 64 caracteres. Usa minúsculas, números y guiones simples.";
const validName = (name) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) && name.length <= 64;
function updateIdentity() {
  const invalid = state.name !== "" && !validName(state.name);
  nameField.setAttribute("aria-invalid", String(invalid));
  $("#name-help").classList.toggle("error", invalid);
  $("#name-help").textContent = invalid ? "Usa un nombre como lectura-kpi-ventas." : defaultNameHelp;
  $("#char-count").textContent = state.description.length + " / 1024";
  $("#tree-name").textContent = (validName(state.name) ? state.name : "mi-skill") + "/";
  updatePreview();
}

nameField.value = state.name;
descriptionField.value = state.description;
nameField.addEventListener("input", () => {
  state.name = nameField.value;
  updateIdentity();
  saveDraft();
});
descriptionField.addEventListener("input", () => {
  state.description = descriptionField.value;
  descriptionField.removeAttribute("aria-invalid");
  updateIdentity();
  saveDraft();
});

function skillFile() {
  const yamlString = (value) => JSON.stringify(value).replace(/[\u0085\u2028\u2029]/g, (char) =>
    "\\u" + char.charCodeAt(0).toString(16).padStart(4, "0"));
  return [
    "---",
    "name: " + yamlString(state.name),
    "description: " + yamlString(state.description.trim()),
    "---",
    "",
    state.markdown.trim(),
    ""
  ].join("\n");
}

function updatePreview() {
  $("#complete-source").textContent = skillFile();
}

const tabs = $$("[data-step]");
function showModule(id, focus = false) {
  const active = tabs.find((tab) => tab.dataset.step === id) || tabs[0];
  for (const tab of tabs) {
    const current = tab === active;
    tab.toggleAttribute("aria-current", current);
    if (current) tab.setAttribute("aria-current", "step");
    const panel = document.getElementById(tab.dataset.step);
    panel.hidden = !current;
  }
  if (focus) {
    const title = document.getElementById(active.dataset.step).querySelector("h2");
    title.focus({ preventScroll: true });
    $(".tabs").scrollIntoView({ block: "start" });
  }
}

window.addEventListener("hashchange", () => showModule(location.hash.slice(1), true));
showModule(location.hash.slice(1));

const exampleField = $("#example");
examples.forEach((example, index) => exampleField.add(new Option(example, String(index))));
exampleField.value = state.example;
taskField.value = state.task;

const questionElements = questions.map(([question, label, help], index) => {
  const row = document.createElement("div");
  row.className = "question";
  const text = document.createElement("p");
  text.id = "question-" + index;
  if (label) {
    const category = document.createElement("strong");
    category.textContent = label;
    text.append(category);
  }
  text.append(question);
  if (help) {
    const detail = document.createElement("small");
    detail.textContent = help;
    text.append(detail);
  }
  const choices = document.createElement("div");
  choices.className = "segmented";
  choices.setAttribute("role", "group");
  choices.setAttribute("aria-labelledby", text.id);
  const buttons = [1, 0].map((answer) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = answer ? "Sí" : "No";
    button.addEventListener("click", () => {
      state.answers[index] = answer;
      renderTest();
      saveDraft();
    });
    choices.append(button);
    return button;
  });
  row.append(text, choices);
  $("#questions").append(row);
  return { row, buttons };
});

function renderTest() {
  for (const [index, { row, buttons }] of questionElements.entries()) {
    const disabled = index > 0 && state.answers[0] === 0;
    row.toggleAttribute("data-disabled", disabled);
    buttons.forEach((button, choice) => {
      button.disabled = disabled;
      button.setAttribute("aria-pressed", String(state.answers[index] === 1 - choice));
    });
  }
  const result = getVerdict(state.answers);
  const answered = state.answers.filter((answer) => answer !== null).length;
  const [title, detail, next, position] = verdicts[result];
  $("#answered").textContent = result === "nonrecurring" ? "FILTRO RESUELTO" : answered + " / 6 RESPUESTAS";
  $("#verdict").dataset.result = result;
  $("#verdict-title").textContent = title || "Evaluación pendiente";
  $("#verdict-text").textContent = detail;
  $("#verdict-next").textContent = next;
  $("#needle").style.left = position + "%";
}

const sectionHeading = /^## Tarea[ \t]*$/m;
function syncTask(task, origin) {
  const oldTask = state.task.trim();
  const nextTask = task.trim();
  state.task = task;
  if (origin === "test" && sectionHeading.test(state.markdown)) {
    const tokens = marked.lexer(state.markdown);
    const start = tokens.findIndex((token) => token.type === "heading" && token.depth === 2 && token.text === "Tarea");
    if (start >= 0) {
      let end = start + 1;
      while (end < tokens.length && !(tokens[end].type === "heading" && tokens[end].depth <= 2)) end++;
      const current = tokens.slice(start + 1, end).map((token) => token.raw).join("").trim();
      const escapeTask = (value) => value.replace(/[\\`*_{}\[\]<>#+.!|]/g, "\\$&");
      if (!current || current === escapeTask(oldTask) || current === oldTask) {
        const updated = "## Tarea\n\n" + (nextTask ? escapeTask(nextTask) + "\n\n" : "");
        tokens.splice(start, end - start, { raw: updated });
        state.markdown = tokens.map((token) => token.raw).join("").trimEnd();
        renderEditor();
      }
    }
  }
  renderTest();
  updatePreview();
  saveDraft();
}

exampleField.addEventListener("change", () => {
  state.example = exampleField.value;
  const task = state.example === "" ? "" : examples[Number(state.example)];
  taskField.value = task;
  state.answers = blankAnswers();
  syncTask(task, "test");
  taskField.focus();
});

taskField.addEventListener("input", () => {
  if (taskField.value !== state.task) state.answers = blankAnswers();
  state.example = "";
  exampleField.value = "";
  syncTask(taskField.value, "test");
});
$("#reset-test").addEventListener("click", () => {
  state.answers = blankAnswers();
  renderTest();
  saveDraft();
});

let guideIndex = 0;
const guideButtons = sections.map((section, index) => {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = section.title;
  button.addEventListener("click", () => {
    guideIndex = index;
    renderGuide();
  });
  $("#outline").append(button);
  return button;
});

function renderGuide() {
  const section = sections[guideIndex];
  guideButtons.forEach((button, index) => button.setAttribute("aria-pressed", String(index === guideIndex)));
  $("#guide-step").textContent = "PASO " + section.step + " DEL MÉTODO";
  $("#guide-title").textContent = section.title;
  $("#guide-info").textContent = section.info;
  $("#guide-example").textContent = "Ejemplo · " + section.example;
}

function renderEditor() {
  const visual = state.mode === "visual";
  rich.hidden = !visual;
  $("#toolbar").hidden = !visual;
  source.hidden = visual;
  $("#visual-mode").setAttribute("aria-pressed", String(visual));
  $("#markdown-mode").setAttribute("aria-pressed", String(!visual));
  if (visual) rich.innerHTML = DOMPurify.sanitize(marked.parse(state.markdown), {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ["img", "iframe", "form", "style", "input", "button", "audio", "video"],
    FORBID_ATTR: ["style", "srcset"]
  });
  else source.value = state.markdown;
}

function saveEditor(markdown) {
  state.markdown = markdown;
  updatePreview();
  saveDraft();
}

const saveVisualEdit = () => saveEditor(turndown.turndown(rich.innerHTML));
rich.addEventListener("input", saveVisualEdit);
source.addEventListener("input", () => saveEditor(source.value));
rich.addEventListener("paste", (event) => {
  event.preventDefault();
  document.execCommand("insertText", false, event.clipboardData.getData("text/plain"));
});
rich.addEventListener("drop", (event) => event.preventDefault());
for (const mode of ["visual", "markdown"]) {
  $("#" + mode + "-mode").addEventListener("click", () => {
    if (state.mode === mode) return;
    state.mode = mode;
    renderEditor();
    saveDraft();
  });
}

function focusSection() {
  const title = sections[guideIndex].title;
  if (state.mode === "markdown") {
    const heading = "## " + title;
    const match = ("\n" + source.value + "\n").indexOf("\n" + heading + "\n");
    source.focus();
    if (match < 0) {
      notice("No se encontró el epígrafe «" + title + "» en el borrador.");
      return;
    }
    const headingEnd = match + heading.length;
    const spacing = source.value.slice(headingEnd).match(/^\n*/)[0];
    if (spacing.length < 2) {
      source.value = source.value.slice(0, headingEnd) + "\n\n" + source.value.slice(headingEnd + spacing.length);
    } else if (source.value[headingEnd + spacing.length] === "#") {
      source.value = source.value.slice(0, headingEnd) + "\n\n" + source.value.slice(headingEnd + 1);
    }
    const position = headingEnd + 2;
    source.setSelectionRange(position, position);
    source.scrollTop = Math.max(0, (source.value.slice(0, position).split("\n").length - 4) * 22);
    return;
  }
  const heading = Array.from(rich.querySelectorAll("h2")).find((item) => item.textContent === title);
  if (!heading) {
    notice("No se encontró el epígrafe «" + title + "» en el borrador.");
    return;
  }
  rich.focus({ preventScroll: true });
  let next = heading.nextElementSibling;
  if (!next || /^H[12]$/.test(next.tagName)) {
    next = document.createElement("p");
    next.append(document.createElement("br"));
    heading.after(next);
  }
  const range = document.createRange();
  range.selectNodeContents(next);
  range.collapse(next.textContent === "");
  window.getSelection().removeAllRanges();
  window.getSelection().addRange(range);
  heading.scrollIntoView({ block: "center" });
}
$("#find-section").addEventListener("click", focusSection);

const table = "<table><thead><tr><th>Columna 1</th><th>Columna 2</th></tr></thead>" +
  "<tbody><tr><td>Dato 1</td><td>Dato 2</td></tr><tr><td>Dato 3</td><td>Dato 4</td></tr></tbody></table><p><br></p>";
let editorSelection;
document.addEventListener("selectionchange", () => {
  const selection = window.getSelection();
  if (selection.rangeCount && rich.contains(selection.anchorNode) && rich.contains(selection.focusNode)) {
    editorSelection = selection.getRangeAt(0).cloneRange();
  }
});
for (const button of $$("[data-format]")) {
  button.addEventListener("mousedown", (event) => event.preventDefault());
  button.addEventListener("click", () => {
    rich.focus();
    const selection = window.getSelection();
    if (editorSelection && rich.contains(editorSelection.commonAncestorContainer)) {
      selection.removeAllRanges();
      selection.addRange(editorSelection);
    }
    const format = button.dataset.format;
    if (format === "table") {
      const current = selection.anchorNode?.parentElement?.closest("table");
      if (current) {
        notice("Sitúa el cursor fuera de la tabla para insertar otra.");
        return;
      }
      document.execCommand("insertHTML", false, table);
    } else if (["p", "h2", "h3"].includes(format)) {
      document.execCommand("formatBlock", false, format);
    } else {
      document.execCommand(format, false);
    }
    saveVisualEdit();
  });
}

function openUploads() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("taller-skills-files", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("files", { keyPath: "path" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

let filesChangedInSession = false;
const database = Promise.resolve().then(openUploads);
const restoreFiles = database.then((db) => new Promise((resolve, reject) => {
  const request = db.transaction("files", "readonly").objectStore("files").getAll();
  request.onsuccess = () => {
    for (const item of request.result) uploads.set(item.path, item);
    renderUploads();
    resolve();
  };
  request.onerror = () => reject(request.error);
})).catch(() => {
  filesChangedInSession = true;
});

async function persistFiles(changes, remove = false) {
  try {
    const db = await database;
    await new Promise((resolve, reject) => {
      const transaction = db.transaction("files", "readwrite");
      transaction.oncomplete = resolve;
      transaction.onabort = () => reject(transaction.error);
      const store = transaction.objectStore("files");
      for (const item of changes) {
        if (remove) store.delete(item.path);
        else store.put(item);
      }
    });
  } catch {
    filesChangedInSession = true;
    notice("Los cambios en los archivos solo estarán disponibles mientras esta pestaña siga abierta.");
  }
}

function fileSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 ** 2) return (bytes / 1024).toLocaleString("es", { maximumFractionDigits: 1 }) + " KB";
  return (bytes / 1024 ** 2).toLocaleString("es", { maximumFractionDigits: 1 }) + " MB";
}

function renderUploads() {
  for (const folder of Object.keys(folders)) {
    const list = $("#uploads-" + folder);
    list.replaceChildren();
    const files = Array.from(uploads.values()).filter((item) => item.folder === folder);
    $("#count-" + folder).textContent = files.length;
    for (const item of files) {
      const row = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = item.file.name + " · " + fileSize(item.file.size);
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Quitar";
      remove.setAttribute("aria-label", "Quitar " + item.file.name + " de " + folder);
      remove.addEventListener("click", () => {
        uploads.delete(item.path);
        renderUploads();
        $("#files-" + folder).focus();
        void persistFiles([item], true);
      });
      row.append(name, remove);
      list.append(row);
    }
  }
}

for (const [folder, description] of Object.entries(folders)) {
  const section = document.createElement("section");
  section.className = "folder-section";
  const title = document.createElement("h3");
  const help = document.createElement("p");
  const input = document.createElement("input");
  const list = document.createElement("ul");
  title.textContent = folder + "/";
  help.textContent = description;
  help.id = "help-" + folder;
  input.type = "file";
  input.multiple = true;
  input.id = "files-" + folder;
  input.setAttribute("aria-label", "Añadir archivos a " + folder);
  input.setAttribute("aria-describedby", help.id);
  list.id = "uploads-" + folder;
  list.className = "uploads";
  input.addEventListener("change", async () => {
    const files = Array.from(input.files);
    input.value = "";
    await restoreFiles;
    const changed = [];
    let skipped = 0;
    let replaced = 0;
    for (const file of files) {
      if (!file.name || file.name === "." || file.name === ".." || /[/\\\u0000-\u001f]/.test(file.name)) {
        skipped++;
        continue;
      }
      const path = folder + "/" + file.name;
      if (uploads.has(path)) replaced++;
      const item = { path, folder, file };
      uploads.set(path, item);
      changed.push(item);
    }
    renderUploads();
    if (skipped || replaced) notice([replaced && "Archivos reemplazados: " + replaced, skipped && "Nombres no válidos: " + skipped].filter(Boolean).join(" · "));
    if (changed.length) void persistFiles(changed);
  });
  section.append(title, help, input, list);
  $("#file-folders").append(section);
}

async function exportZip() {
  if (!validName(state.name) || !state.description.trim()) {
    const problem = !validName(state.name) ? nameField : descriptionField;
    if (location.hash !== "#identidad") location.hash = "identidad";
    showModule("identidad");
    problem.setAttribute("aria-invalid", "true");
    requestAnimationFrame(() => { showModule("identidad"); problem.focus(); });
    notice(problem === nameField ? "Escribe un nombre válido para la carpeta." : "Escribe una descripción para la skill.");
    return;
  }
  const buttons = $$("[data-export]");
  buttons.forEach((button) => { button.disabled = true; });
  try {
    await restoreFiles;
    const name = state.name;
    const zip = new JSZip();
    const root = zip.folder(name);
    root.file("SKILL.md", skillFile());
    for (const folder of Object.keys(folders)) root.folder(folder);
    const files = Array.from(uploads.values());
    await Promise.all(files.map(async (item) => {
      root.file(item.path, await item.file.arrayBuffer());
    }));
    const archive = await zip.generateAsync({ type: "blob", compression: "DEFLATE" });
    const url = URL.createObjectURL(archive);
    const link = document.createElement("a");
    link.href = url;
    link.download = name + ".zip";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    notice(filesChangedInSession ? "ZIP generado con los archivos disponibles en esta pestaña." : "ZIP generado.");
  } catch {
    notice("No se pudo generar el ZIP. Vuelve a intentarlo con los archivos disponibles.");
  } finally {
    buttons.forEach((button) => { button.disabled = false; });
  }
}

for (const button of $$("[data-export]")) button.addEventListener("click", exportZip);
updateIdentity();
renderTest();
renderGuide();
renderEditor();
renderUploads();
