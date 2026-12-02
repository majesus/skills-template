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
const reservedName = (name) => /anthropic|claude/.test(name);
const validName = (name) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name) && name.length <= 64 && !reservedName(name);
const defaultDescriptionHelp = "Indica qué hace y cuándo se usa. Si hay una petición parecida que debe quedar fuera, inclúyela.";
function nameProblem(name) {
  if (name === "" || validName(name)) return "";
  if (reservedName(name)) return "El nombre no puede contener las palabras reservadas «anthropic» ni «claude».";
  if (/[A-ZÁÉÍÓÚÑ]/.test(name)) return "Usa solo minúsculas, como nombre-de-la-skill.";
  if (/[áéíóúñü]/.test(name)) return "Evita tildes y eñes en el nombre de la carpeta, como nombre-de-la-skill.";
  if (/\s/.test(name)) return "Sustituye los espacios por guiones, como nombre-de-la-skill.";
  return "Usa un nombre como nombre-de-la-skill: minúsculas, números y guiones simples, sin guion al principio ni al final.";
}
const descriptionProblem = (text) => /[<>]/.test(text) ? "La descripción no puede contener los signos < ni >." : "";
function updateIdentity() {
  const problem = nameProblem(state.name);
  nameField.setAttribute("aria-invalid", String(Boolean(problem)));
  $("#name-help").classList.toggle("error", Boolean(problem));
  $("#name-help").textContent = problem || defaultNameHelp;
  const descProblem = descriptionProblem(state.description);
  if (descProblem) descriptionField.setAttribute("aria-invalid", "true");
  $("#desc-help").classList.toggle("error", Boolean(descProblem));
  $("#desc-help").textContent = descProblem || defaultDescriptionHelp;
  $("#char-count").textContent = state.description.length + " / 1024";
  $("#tree-name").textContent = (validName(state.name) ? state.name : "mi-skill") + "/";
  updateMineOption();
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
  renderChecks();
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
  renderChecks();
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

function mineTask() {
  const description = state.description.trim();
  const first = description.split(/(?<=[.!?])\s/)[0].replace(/\.$/, "");
  return first || state.name.replace(/-/g, " ");
}

// «Mi skill»: la skill con nombre aparece en el test, resaltada en rojo tenue.
function updateMineOption() {
  const name = state.name.trim();
  let option = exampleField.querySelector("option[data-mine]");
  if (!name) {
    if (option) option.remove();
    if (state.example === "mine") state.example = "";
  } else {
    if (!option) {
      option = new Option("", "mine");
      option.dataset.mine = "";
      exampleField.add(option, 1);
    }
    option.textContent = "Mi skill · " + name;
  }
  exampleField.value = state.example;
  if (exampleField.value !== state.example) exampleField.value = "";
  exampleField.toggleAttribute("data-mine", exampleField.value === "mine");
  const chip = $("#mine-chip");
  chip.hidden = !name || exampleField.value === "mine";
  chip.textContent = "Evaluar mi skill: " + name;
}
$("#mine-chip").addEventListener("click", () => {
  exampleField.value = "mine";
  exampleField.dispatchEvent(new Event("change"));
});

exampleField.addEventListener("change", () => {
  state.example = exampleField.value;
  updateMineOption();
  const task = state.example === "" ? "" : state.example === "mine" ? mineTask() : examples[Number(state.example)];
  taskField.value = task;
  state.answers = blankAnswers();
  syncTask(task, "test");
  taskField.focus();
});

taskField.addEventListener("input", () => {
  if (taskField.value !== state.task) state.answers = blankAnswers();
  state.example = "";
  exampleField.value = "";
  updateMineOption();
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
  $("#md-tools").hidden = visual;
  $("#table-form").hidden = true;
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
      notice("No se encontró el epígrafe «" + title + "». Pulsa «Añadir los apartados que falten».");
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
  const heading = Array.from(rich.querySelectorAll("h2")).find((item) => item.textContent.trim() === title);
  if (!heading) {
    notice("No se encontró el epígrafe «" + title + "». Pulsa «Añadir los apartados que falten».");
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

const tableForm = $("#table-form");
const clamp = (field, min, max) => Math.min(max, Math.max(min, Math.round(Number(field.value)) || min));
function tableSize() {
  const cols = clamp($("#table-cols"), 1, 8);
  const rows = clamp($("#table-rows"), 1, 20);
  $("#table-cols").value = cols;
  $("#table-rows").value = rows;
  return { cols, rows };
}
function tableHtml({ cols, rows }) {
  const cells = (tag, label, row) => Array.from({ length: cols }, (_, i) =>
    "<" + tag + ">" + label + (tag === "th" ? " " + (i + 1) : " " + (row * cols + i + 1)) + "</" + tag + ">").join("");
  return "<table><thead><tr>" + cells("th", "Columna") + "</tr></thead><tbody>" +
    Array.from({ length: rows }, (_, row) => "<tr>" + cells("td", "Dato", row) + "</tr>").join("") +
    "</tbody></table><p><br></p>";
}
function tableMarkdown({ cols, rows }) {
  const line = (cells) => "| " + cells.join(" | ") + " |";
  const header = line(Array.from({ length: cols }, (_, i) => "Columna " + (i + 1)));
  const rule = line(Array.from({ length: cols }, () => "---"));
  const body = Array.from({ length: rows }, (_, row) =>
    line(Array.from({ length: cols }, (_, i) => "Dato " + (row * cols + i + 1))));
  return [header, rule, ...body].join("\n");
}
function openTableForm() {
  tableForm.hidden = false;
  $("#table-cols").focus();
  $("#table-cols").select();
}
function closeTableForm(returnFocus = true) {
  tableForm.hidden = true;
  if (!returnFocus) return;
  (state.mode === "markdown" ? source : rich).focus();
}
$("#table-cancel").addEventListener("click", () => closeTableForm());
tableForm.addEventListener("keydown", (event) => { if (event.key === "Escape") closeTableForm(); });
$("#md-table").addEventListener("click", openTableForm);
tableForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const size = tableSize();
  if (state.mode === "markdown") {
    const start = source.selectionStart ?? source.value.length;
    const end = source.selectionEnd ?? start;
    const before = source.value.slice(0, start);
    const after = source.value.slice(end);
    const lead = before === "" || before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
    const trail = after === "" || after.startsWith("\n\n") ? "\n" : after.startsWith("\n") ? "\n\n" : "\n\n";
    const text = lead + tableMarkdown(size) + trail;
    source.value = before + text + after;
    tableForm.hidden = true;
    source.focus();
    source.setSelectionRange(before.length + text.length, before.length + text.length);
    saveEditor(source.value);
    return;
  }
  rich.focus();
  const selection = window.getSelection();
  if (editorSelection && rich.contains(editorSelection.commonAncestorContainer)) {
    selection.removeAllRanges();
    selection.addRange(editorSelection);
  }
  if (selection.anchorNode?.parentElement?.closest("table")) {
    notice("Sitúa el cursor fuera de la tabla para insertar otra.");
    return;
  }
  document.execCommand("insertHTML", false, tableHtml(size));
  tableForm.hidden = true;
  saveVisualEdit();
});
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
      openTableForm();
      return;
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
    const files = Array.from(uploads.values()).filter((item) => item.folder === folder)
      .sort((a, b) => a.path.localeCompare(b.path, "es"));
    $("#count-" + folder).textContent = files.length;
    $("#count-" + folder).closest("li").classList.toggle("empty", files.length === 0);
    for (const item of files) {
      const row = document.createElement("li");
      const name = document.createElement("span");
      name.textContent = item.path.slice(folder.length + 1) + " · " + fileSize(item.file.size);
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
  renderChecks();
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
  if (!validName(state.name) || !state.description.trim() || descriptionProblem(state.description)) {
    const problem = !validName(state.name) ? nameField : descriptionField;
    if (location.hash !== "#identidad") location.hash = "identidad";
    showModule("identidad");
    problem.setAttribute("aria-invalid", "true");
    requestAnimationFrame(() => { showModule("identidad"); problem.focus(); });
    notice(problem === nameField ? "Escribe un nombre válido para la carpeta." : (descriptionProblem(state.description) || "Escribe una descripción para la skill."));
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

// ---------- Revisión de calidad ----------
function sectionContents(markdown) {
  const map = new Map();
  let current = null;
  for (const token of marked.lexer(markdown)) {
    if (token.type === "heading" && token.depth <= 2) {
      current = token.depth === 2 ? token.text.trim() : null;
      if (current && !map.has(current)) map.set(current, []);
      continue;
    }
    if (current && token.type !== "space") map.get(current).push(token);
  }
  return map;
}

const citedPaths = (markdown) =>
  Array.from(new Set(markdown.match(/(?:references|assets|scripts)\/[^\s`)'"»,;]+/g) || []))
    .map((path) => path.replace(/[.:]+$/, ""));

function qualityChecks() {
  const contents = sectionContents(state.markdown);
  const filled = sections.filter(({ title }) => (contents.get(title) || []).length > 0);
  const missing = sections.filter((section) => !filled.includes(section)).map(({ title }) => "«" + title + "»");
  const steps = contents.get("Qué hace") || [];
  const limits = contents.get("Qué no debe hacer") || [];
  const description = state.description.trim();
  const cited = citedPaths(state.markdown);
  const absent = cited.filter((path) => !uploads.has(path));
  const uncited = Array.from(uploads.keys()).filter((path) => !state.markdown.includes(path));
  const lines = state.markdown.split("\n").length;
  const verdict = getVerdict(state.answers);
  return [
    {
      ok: validName(state.name), target: "identidad",
      title: "Nombre de carpeta válido",
      detail: nameProblem(state.name) || "Minúsculas, números y guiones; sin «anthropic» ni «claude»."
    }, {
      ok: description.length >= 40 && /(usar|úsala|úsalo|cuando|al pedir|se usa)/i.test(description) && !descriptionProblem(description),
      target: "identidad",
      title: "La descripción dice qué hace y cuándo usarla",
      detail: "Claude lee solo la descripción para decidir si activa la skill."
    }, {
      ok: /(no usar|no se usa|no la uses|no lo uses|excluye|queda fuera|no sirve para)/i.test(description),
      target: "identidad",
      title: "La descripción marca qué queda fuera",
      detail: "Una exclusión evita activaciones por error con peticiones parecidas."
    }, {
      ok: description !== "" && !/(\b(puedo|puedes|te ayud\w*|ayudarte|podemos|mi |mis |tu |tus )|úsame)/i.test(description),
      target: "practicas",
      title: "La descripción no habla en primera ni segunda persona",
      detail: "Mejor «Redacta la lectura…» que «Puedo ayudarte…»: se inserta en las instrucciones del sistema."
    }, {
      ok: verdict === "skill", target: "decision",
      title: "El test de decisión recomienda una skill",
      detail: verdict === "pending" ? "Faltan respuestas en el test." : "Veredicto actual: " + verdicts[verdict][0] + "."
    }, {
      ok: missing.length === 0, target: "redaccion",
      title: "Los seis apartados están redactados",
      detail: missing.length ? "Sin contenido: " + missing.join(", ") + "." : "Tarea, uso, necesidades, pasos, entrega y límites."
    }, {
      ok: steps.some((token) => token.type === "list" && token.ordered), target: "redaccion",
      title: "«Qué hace» enumera los pasos en orden",
      detail: "Usa una lista numerada: un paso, una acción comprobable."
    }, {
      ok: limits.length > 0, target: "redaccion",
      title: "«Qué no debe hacer» fija los límites",
      detail: "Por ejemplo: no inventar cifras, no atribuir causas, no decidir sobre personas."
    }, {
      ok: absent.length === 0 && uncited.length === 0, target: "paquete",
      title: "Archivos citados y archivos del ZIP coinciden",
      detail: absent.length ? "Citados sin subir: " + absent.join(", ") + "."
        : uncited.length ? "Subidos sin citar en SKILL.md: " + uncited.join(", ") + "."
        : "Cada archivo de apoyo se menciona en el procedimiento."
    }, {
      ok: lines <= 500, target: "practicas",
      title: "Extensión manejable",
      detail: lines + " líneas. Se recomienda no superar 500; lo demás, en references/."
    }
  ];
}

function renderChecks() {
  const list = $("#checks");
  if (!list) return;
  let checks;
  try { checks = qualityChecks(); } catch { return; }
  list.replaceChildren();
  for (const check of checks) {
    const item = document.createElement("li");
    item.dataset.ok = String(check.ok);
    const link = document.createElement("a");
    link.href = "#" + check.target;
    const status = document.createElement("span");
    status.className = "sr-only";
    status.textContent = check.ok ? "Cumplido: " : "Pendiente: ";
    const title = document.createElement("strong");
    title.textContent = check.title;
    const detail = document.createElement("small");
    detail.textContent = check.detail;
    link.append(status, title);
    item.append(link, detail);
    list.append(item);
  }
  const passed = checks.filter((check) => check.ok).length;
  $("#review-score").textContent = passed + " / " + checks.length;
  const done = {
    identidad: checks[0].ok && checks[1].ok,
    decision: getVerdict(state.answers) !== "pending",
    redaccion: checks[5].ok,
    paquete: false
  };
  for (const tab of tabs) {
    tab.toggleAttribute("data-done", Boolean(done[tab.dataset.step]));
    const label = tab.querySelector(".tab-state");
    if (label) label.textContent = done[tab.dataset.step] ? " (completado)" : "";
  }
}

for (const tab of tabs) {
  const mark = document.createElement("span");
  mark.className = "tab-check";
  mark.setAttribute("aria-hidden", "true");
  mark.textContent = "✓";
  const label = document.createElement("span");
  label.className = "sr-only tab-state";
  tab.append(mark, label);
}

// ---------- Apartados que faltan ----------
$("#restore-sections").addEventListener("click", () => {
  const contents = sectionContents(state.markdown);
  const missing = sections.filter(({ title }) => !contents.has(title));
  if (!missing.length) {
    notice("Los seis apartados ya están en el borrador.");
    return;
  }
  state.markdown = (state.markdown.trimEnd() + "\n\n" + missing.map(({ title }) => "## " + title).join("\n\n")).trim();
  renderEditor();
  saveEditor(state.markdown);
  notice("Apartados añadidos: " + missing.map(({ title }) => title).join(", ") + ".");
});

// ---------- Copiar y descargar SKILL.md ----------
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

$("#copy-skill").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(skillFile());
    notice("SKILL.md copiado al portapapeles.");
  } catch {
    const helper = document.createElement("textarea");
    helper.value = skillFile();
    helper.setAttribute("readonly", "");
    helper.className = "sr-only";
    document.body.append(helper);
    helper.select();
    const copied = document.execCommand("copy");
    helper.remove();
    notice(copied ? "SKILL.md copiado al portapapeles." : "No se pudo copiar. Abre «Ver el SKILL.md completo» y cópialo a mano.");
  }
});

$("#download-skill").addEventListener("click", () => {
  downloadBlob(new Blob([skillFile()], { type: "text/markdown;charset=utf-8" }), "SKILL.md");
});

// ---------- Ejemplo, importación y borrador nuevo ----------
const defaultState = () => ({
  name: "", description: "", task: "", example: "", answers: blankAnswers(), markdown: scaffold, mode: state.mode
});

const hasContent = () => Boolean(state.name || state.description.trim() || state.task.trim() ||
  state.markdown.trim() !== scaffold || uploads.size || state.answers.some((answer) => answer !== null));

async function clearStoredFiles() {
  try {
    const db = await database;
    await new Promise((resolve, reject) => {
      const transaction = db.transaction("files", "readwrite");
      transaction.oncomplete = resolve;
      transaction.onabort = () => reject(transaction.error);
      transaction.objectStore("files").clear();
    });
  } catch {
    filesChangedInSession = true;
  }
}

async function replaceDraft(next, files) {
  await restoreFiles;
  Object.assign(state, next);
  if (files) {
    uploads.clear();
    await clearStoredFiles();
    for (const item of files) uploads.set(item.path, item);
    if (files.length) await persistFiles(files);
  }
  nameField.value = state.name;
  descriptionField.value = state.description;
  descriptionField.removeAttribute("aria-invalid");
  taskField.value = state.task;
  exampleField.value = state.example;
  renderEditor();
  renderUploads();
  renderTest();
  updateIdentity();
  saveDraft();
}

const confirmReplace = (what) => !hasContent() ||
  window.confirm(what + " sustituirá el borrador actual. ¿Quieres continuar?");

for (const button of $$("[data-load-sample]")) {
  button.addEventListener("click", async () => {
    if (!confirmReplace("Cargar el ejemplo")) return;
    const files = sampleSkill.files.map(({ path, text }) => ({
      path, folder: path.split("/")[0],
      file: new File([text], path.split("/").pop(), { type: "text/markdown" })
    }));
    await replaceDraft({
      name: sampleSkill.name, description: sampleSkill.description, task: sampleSkill.task,
      example: sampleSkill.example, answers: sampleSkill.answers.slice(), markdown: sampleSkill.markdown
    }, files);
    notice("Ejemplo cargado: lectura-kpi-ventas, con dos archivos de apoyo.");
  });
}

$("#new-draft").addEventListener("click", async () => {
  if (!hasContent()) {
    notice("El borrador ya está vacío.");
    return;
  }
  if (!window.confirm("Se borrarán la identidad, el test, el texto y los archivos. ¿Quieres empezar de nuevo?")) return;
  await replaceDraft(defaultState(), []);
  location.hash = "identidad";
  notice("Borrador nuevo.");
});

function parseFrontmatter(yaml) {
  const result = {};
  const lines = yaml.split("\n");
  for (let index = 0; index < lines.length; index++) {
    const match = lines[index].match(/^([A-Za-z_-]+):\s*(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    if (/^[>|][+-]?$/.test(value)) {
      const parts = [];
      while (index + 1 < lines.length && (/^\s+\S/.test(lines[index + 1]) || lines[index + 1].trim() === "")) {
        parts.push(lines[++index].trim());
      }
      value = value[0] === ">" ? parts.join(" ").replace(/\s+/g, " ").trim() : parts.join("\n").trim();
    } else if (value.startsWith('"')) {
      try { value = JSON.parse(value); } catch { value = value.replace(/^"|"$/g, ""); }
    } else if (value.startsWith("'")) {
      value = value.replace(/^'|'$/g, "").replace(/''/g, "'");
    }
    result[match[1]] = value;
  }
  return result;
}

function parseSkill(text) {
  const normalized = text.replace(/^﻿/, "").replace(/\r\n?/g, "\n");
  const match = normalized.match(/^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/);
  if (!match) return { meta: {}, body: normalized.trim() };
  return { meta: parseFrontmatter(match[1]), body: normalized.slice(match[0].length).trim() };
}

async function importSkill(file) {
  let text;
  let folderName = "";
  let files = null;
  let skipped = 0;
  if (/\.zip$/i.test(file.name)) {
    const zip = await JSZip.loadAsync(file);
    const entries = Object.values(zip.files).filter((entry) => !entry.dir && !entry.name.startsWith("__MACOSX/"));
    const skillEntry = entries.filter((entry) => /(^|\/)SKILL\.md$/.test(entry.name))
      .sort((a, b) => a.name.length - b.name.length)[0];
    if (!skillEntry) throw new Error("El ZIP no contiene ningún SKILL.md.");
    const prefix = skillEntry.name.slice(0, -"SKILL.md".length);
    folderName = prefix.replace(/\/$/, "").split("/").pop();
    text = await skillEntry.async("string");
    files = [];
    for (const entry of entries) {
      if (entry === skillEntry) continue;
      const relative = entry.name.startsWith(prefix) ? entry.name.slice(prefix.length) : "";
      const parts = relative.split("/");
      if (!relative || parts.length < 2 || !(parts[0] in folders) || parts.some((part) => !part || part === "." || part === "..")) {
        skipped++;
        continue;
      }
      const blob = await entry.async("blob");
      files.push({ path: relative, folder: parts[0], file: new File([blob], parts[parts.length - 1]) });
    }
  } else {
    text = await file.text();
  }
  const { meta, body } = parseSkill(text);
  await replaceDraft({
    name: meta.name || folderName || state.name,
    description: meta.description || "",
    markdown: body || scaffold
  }, files);
  const extra = files ? " Archivos de apoyo: " + files.length + "." : "";
  notice("Skill importada." + extra + (skipped ? " Archivos ignorados fuera de references/, assets/ o scripts/: " + skipped + "." : ""));
}

const importField = $("#import-file");
$("#import-button").addEventListener("click", () => importField.click());
importField.addEventListener("change", async () => {
  const file = importField.files[0];
  importField.value = "";
  if (!file) return;
  if (!confirmReplace("Importar «" + file.name + "»")) return;
  try {
    await importSkill(file);
  } catch (error) {
    notice(error && error.message === "El ZIP no contiene ningún SKILL.md." ? error.message : "No se pudo leer el archivo. Usa un ZIP de skill o un SKILL.md.");
  }
});

updateIdentity();
renderTest();
renderGuide();
renderEditor();
renderUploads();
