// Builds out/LangChain_LangGraph_Langfuse.pptx  (run: node build.js)
const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");
const React = require("react");
const RDS = require("react-dom/server");
const sharp = require("sharp");
const FA = require("react-icons/fa");
const { applyTheme } = require("C:/Users/sureshbabum_500214/AppData/Roaming/Claude/local-agent-mode-sessions/skills-plugin/c34ec6f3-32b6-47df-9567-ce416c224e1a/e4c5a42d-edbb-4d71-a6c9-ad793bbbb64e/skills/pptx/scripts/apply_theme.js");

const OUT = path.join(__dirname, "out", "LangChain_LangGraph_Langfuse.pptx");
const SHOTS = path.join(__dirname, "screenshots");
const DATA = path.join(__dirname, "data");

// ---------- theme: Wavemaker blue + white + black ----------
const THEME = {
  name: "Wavemaker",
  headFontFace: "Calibri",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "111111", lt1: "FFFFFF", dk2: "0B5C94", lt2: "EAF5FD",
    accent1: "1B9BE7", accent2: "0B5C94", accent3: "6CC0F2", accent4: "5A6570",
    accent5: "111111", accent6: "CFE6F7", hlink: "1B9BE7", folHlink: "5A6570",
  },
};
const BLUE = "1B9BE7", DEEP = "0B5C94", TINT = "EAF5FD", INK = "111111", GRAY = "5A6570", EDGE = "CFE6F7";

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "LangChain, LangGraph and Langfuse";
pres.author = "Wavemaker";
pres.company = "Wavemaker";
const C = pres.SchemeColor;

const W = 13.333, ML = 0.6, CW = W - 2 * ML; // content width 12.133
let oid = 0;
const name = (p) => `${p}-${++oid}`;

// ---------- layouts ----------
pres.defineSlideMaster({
  title: "TITLE_BLUE",
  background: { color: C.accent1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: ML, y: 2.25, w: 8.2, h: 1.9, fontSize: 48, bold: true, color: C.background1, margin: 0, valign: "top", align: "left" }, text: "Click to edit" } },
    { placeholder: { options: { name: "subtitle", type: "body", x: ML, y: 4.3, w: 8.0, h: 0.9, fontSize: 22, color: C.background1, margin: 0, valign: "top" }, text: "Click to edit" } },
    { placeholder: { options: { name: "tag", type: "body", x: ML, y: 6.55, w: 8.0, h: 0.4, fontSize: 14, color: C.background1, margin: 0, valign: "middle" }, text: "Click to edit" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: C.background1 },
  slideNumber: { x: W - ML - 0.6, y: 7.0, w: 0.6, h: 0.3, fontSize: 10, color: C.accent4, align: "right" },
  objects: [
    { text: { text: "Wavemaker   |   LangChain  ·  LangGraph  ·  Langfuse", options: { x: ML, y: 7.0, w: 8, h: 0.3, fontSize: 10, color: C.accent4, margin: 0, valign: "middle" } } },
    { placeholder: { options: { name: "kicker", type: "body", x: ML, y: 0.45, w: 8, h: 0.3, fontSize: 13, bold: true, color: C.accent1, charSpacing: 2, margin: 0, valign: "middle" }, text: "Click to edit" } },
    { placeholder: { options: { name: "title", type: "title", x: ML, y: 0.8, w: CW, h: 0.85, fontSize: 36, bold: true, color: C.text1, margin: 0, valign: "top", align: "left" }, text: "Click to edit" } },
  ],
});

// ---------- helpers ----------
function txt(slide, text, o = {}) {
  slide.addText(text, Object.assign({ isTextBox: true, margin: 0, fontSize: 14, color: C.text1, valign: "top", objectName: name("text") }, o));
}
function box(slide, x, y, w, h, o = {}) {
  slide.addShape(o.round === false ? pres.ShapeType.rect : pres.ShapeType.roundRect,
    Object.assign({ x, y, w, h, rectRadius: 0.12, fill: { color: C.background2 }, line: { color: C.background2, width: 0 }, objectName: name("shape") }, o.shape || {}));
}
function arrow(slide, x1, y1, x2, y2, o = {}) {
  const opts = {
    x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
    line: { color: o.color || C.accent4, width: o.width || 1.5, endArrowType: o.noHead ? undefined : "triangle", dashType: o.dash },
    objectName: name("arrow"),
  };
  if (x2 < x1) opts.flipH = true;
  if (y2 < y1) opts.flipV = true;
  slide.addShape(pres.ShapeType.line, opts);
}
async function iconPng(name_, color = "FFFFFF", size = 256) {
  const Comp = FA[name_];
  if (!Comp) throw new Error("Unknown icon " + name_);
  const svg = RDS.renderToStaticMarkup(React.createElement(Comp, { color: "#" + color, size: String(size) }));
  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return "image/png;base64," + buf.toString("base64");
}
const ICONS = {};
async function loadIcons(names) { for (const n of names) ICONS[n] = await iconPng(n); }
function iconDot(slide, n, cx, cy, d = 0.62, fill = C.accent1) {
  slide.addShape(pres.ShapeType.ellipse, { x: cx, y: cy, w: d, h: d, fill: { color: fill }, line: { color: fill, width: 0 }, objectName: name("icon-bg") });
  const s = d * 0.5;
  slide.addImage({ data: ICONS[n], x: cx + (d - s) / 2, y: cy + (d - s) / 2, w: s, h: s, altText: n.replace("Fa", "") + " icon", objectName: name("icon") });
}
function numDot(slide, n, cx, cy, d = 0.55) {
  slide.addShape(pres.ShapeType.ellipse, { x: cx, y: cy, w: d, h: d, fill: { color: C.accent1 }, line: { color: C.accent1, width: 0 }, objectName: name("num-bg") });
  txt(slide, String(n), { x: cx, y: cy, w: d, h: d, fontSize: 18, bold: true, color: C.background1, align: "center", valign: "middle" });
}
function chip(slide, label, x, y, w, h, o = {}) {
  const dark = o.dark;
  slide.addShape(pres.ShapeType.roundRect, {
    x, y, w, h, rectRadius: 0.1, fill: { color: dark ? C.accent1 : C.background1 },
    line: { color: dark ? C.accent1 : C.accent1, width: 1 }, objectName: name("chip"),
  });
  txt(slide, o.sub ? [{ text: label, options: { bold: true, fontSize: o.fs || 14, breakLine: true } }, { text: o.sub, options: { fontSize: 11, color: dark ? C.background1 : C.accent4 } }] : label,
    { x, y, w, h, align: "center", valign: "middle", bold: !o.sub, fontSize: o.fs || 14, color: dark ? C.background1 : C.text1 });
}
function code(slide, lines, x, y, w, h, fs = 12) {
  box(slide, x, y, w, h);
  const KEYWORDS = new Set(["class", "def", "return", "from", "import", "with", "for", "in", "None"]);
  const mono = { fontFace: "Courier New", fontSize: fs };
  const runs = [];
  lines.forEach((line, i) => {
    const hash = line.indexOf("#");
    const body = hash >= 0 ? line.slice(0, hash) : line;
    const cm = hash >= 0 ? line.slice(hash) : "";
    const lineRuns = [];
    // single capture group: split() returns each keyword exactly once
    body.split(/\b(class|def|return|from|import|with|for|in|None)\b/).forEach((p) => {
      if (!p) return;
      const k = KEYWORDS.has(p);
      lineRuns.push({ text: p, options: Object.assign({}, mono, { color: k ? C.accent2 : C.text1, bold: k }) });
    });
    if (cm) lineRuns.push({ text: cm, options: Object.assign({}, mono, { color: C.accent4 }) });
    if (!lineRuns.length) lineRuns.push({ text: " ", options: Object.assign({}, mono) });
    if (i < lines.length - 1) lineRuns[lineRuns.length - 1].options.breakLine = true;
    runs.push(...lineRuns);
  });
  txt(slide, runs, { x: x + 0.25, y: y + 0.2, w: w - 0.5, h: h - 0.4, fontFace: "Courier New", fontSize: fs, paraSpaceAfter: 0 });
}
function content(section, kicker, title, notes) {
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
  s.addText(kicker, { placeholder: "kicker" });
  s.addText(title, { placeholder: "title" });
  if (notes) s.addNotes(notes);
  return s;
}
function tile(slide, x, y, w, h, iconName, title, desc, o = {}) {
  box(slide, x, y, w, h);
  iconDot(slide, iconName, x + 0.3, y + 0.3, 0.62);
  txt(slide, title, { x: x + 0.3, y: y + 1.05, w: w - 0.6, h: 0.4, fontSize: o.tfs || 19, bold: true });
  txt(slide, desc, { x: x + 0.3, y: y + 1.5, w: w - 0.6, h: h - 1.65, fontSize: o.dfs || 14, color: C.text1 });
}
function shotOrPlaceholder(slide, file, x, y, w, h, alt, label) {
  const p = path.join(SHOTS, file);
  slide.addShape(pres.ShapeType.roundRect, { x: x - 0.06, y: y - 0.06, w: w + 0.12, h: h + 0.12, rectRadius: 0.08, fill: { color: C.background1 }, line: { color: C.accent6, width: 1.25 }, objectName: name("frame") });
  if (fs.existsSync(p)) {
    slide.addImage({ path: p, x, y, w, h, altText: alt, objectName: name("screenshot") });
  } else {
    box(slide, x, y, w, h);
    txt(slide, "Screenshot slot: " + label, { x, y, w, h, align: "center", valign: "middle", color: C.accent4, fontSize: 14 });
  }
}
const readJson = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8")); } catch { return d; } };

// ---------- deck ----------
async function main() {
  await loadIcons(["FaCubes", "FaProjectDiagram", "FaEye", "FaRoute", "FaTools", "FaSearch", "FaFileAlt", "FaCode",
    "FaUserCheck", "FaSave", "FaStream", "FaSitemap", "FaChartLine", "FaClipboardCheck", "FaDollarSign", "FaLayerGroup",
    "FaServer", "FaDatabase", "FaRocket", "FaShieldAlt", "FaSyncAlt", "FaUsers", "FaPuzzlePiece", "FaFlask", "FaStar",
    "FaCommentDots", "FaBalanceScale", "FaMicrochip", "FaBolt", "FaPause", "FaListOl", "FaQuestionCircle", "FaHistory", "FaCheck"]);

  ICONS["FaCommentDotsBlue"] = await iconPng("FaCommentDots", BLUE);

  // 1 -- title
  pres.addSection({ title: "Opening" });
  {
    const s = pres.addSlide({ masterName: "TITLE_BLUE", sectionTitle: "Opening" });
    s.addText("LangChain, LangGraph and Langfuse", { placeholder: "title" });
    s.addText("Building observable, production-ready LLM applications", { placeholder: "subtitle" });
    s.addText("Developer session   |   Wavemaker", { placeholder: "tag" });
    const items = [["FaCubes", "Build", "LangChain"], ["FaProjectDiagram", "Orchestrate", "LangGraph"], ["FaEye", "Observe", "Langfuse"]];
    items.forEach(([ic, a, b], i) => {
      const cy = 1.55 + i * 1.75, cx = 9.55;
      s.addShape(pres.ShapeType.roundRect, { x: cx, y: cy, w: 3.2, h: 1.4, rectRadius: 0.15, fill: { color: C.background1 }, line: { color: C.background1, width: 0 }, objectName: name("title-card") });
      iconDot(s, ic, cx + 0.3, cy + 0.38, 0.64);
      txt(s, a, { x: cx + 1.1, y: cy + 0.3, w: 1.9, h: 0.4, fontSize: 20, bold: true, color: C.text1, valign: "middle" });
      txt(s, b, { x: cx + 1.1, y: cy + 0.72, w: 1.9, h: 0.35, fontSize: 15, color: C.accent4, valign: "middle" });
    });
    s.addNotes("Welcome. This session covers three tools that work together: LangChain for components, LangGraph for control flow, and Langfuse for observability. We finish with a live demo: a customer support agent that uses all three.");
  }

  // 2 -- agenda
  {
    const s = content("Opening", "AGENDA", "What we'll cover",
      "Six parts. The first five build up concepts for developers; the demo ties them together. Roughly 30 minutes including questions.");
    const items = [
      ["FaQuestionCircle", "Why these tools", "The gap between a prototype and production"],
      ["FaCubes", "LangChain", "Prompts, models, retrieval and tools"],
      ["FaProjectDiagram", "LangGraph", "Stateful workflows with loops and approvals"],
      ["FaEye", "Langfuse", "Tracing, prompts, evals and scores"],
      ["FaRocket", "Live demo", "VoltKart support assistant, end to end"],
      ["FaCheck", "Wrap-up", "Lessons learned and next steps"],
    ];
    const w = 3.85, g = 0.2915, h = 2.1;
    items.forEach(([ic, t, d], i) => {
      const x = ML + (i % 3) * (w + g), y = 1.95 + Math.floor(i / 3) * (h + 0.3);
      box(s, x, y, w, h);
      iconDot(s, ic, x + 0.3, y + 0.3, 0.62);
      txt(s, String(i + 1).padStart(2, "0"), { x: x + w - 1.0, y: y + 0.3, w: 0.7, h: 0.62, fontSize: 26, bold: true, color: C.accent3, align: "right", valign: "middle" });
      txt(s, t, { x: x + 0.3, y: y + 1.05, w: w - 0.6, h: 0.4, fontSize: 20, bold: true });
      txt(s, d, { x: x + 0.3, y: y + 1.5, w: w - 0.6, h: 0.5, fontSize: 14, color: C.text1 });
    });
  }

  // 3 -- challenge
  pres.addSection({ title: "Why these tools" });
  {
    const s = content("Why these tools", "WHY THESE TOOLS", "From prototype to production is hard",
      "A single prompt demo works in an afternoon. Production needs three things the model cannot give you by itself: structure, safety, and visibility.");
    const rows = [
      ["FaRoute", "Orchestration", "Real tasks need several steps: retrieve, call tools, retry, branch. One prompt is not enough."],
      ["FaShieldAlt", "Reliability", "Models are non-deterministic. You need typed outputs, guardrails and human approval for risky actions."],
      ["FaEye", "Visibility", "Without traces and evals you can't tell why an answer was wrong, what it cost, or whether a change helped."],
    ];
    rows.forEach(([ic, t, d], i) => {
      const y = 1.95 + i * 1.65;
      box(s, ML, y, 7.2, 1.45);
      iconDot(s, ic, ML + 0.3, y + 0.42, 0.62);
      txt(s, t, { x: ML + 1.2, y: y + 0.2, w: 5.7, h: 0.4, fontSize: 20, bold: true });
      txt(s, d, { x: ML + 1.2, y: y + 0.62, w: 5.7, h: 0.75, fontSize: 14 });
    });
    // right: the answer
    const px = 8.2, pw = W - ML - px;
    s.addShape(pres.ShapeType.roundRect, { x: px, y: 1.95, w: pw, h: 4.75, rectRadius: 0.15, fill: { color: C.accent1 }, line: { color: C.accent1, width: 0 }, objectName: name("panel") });
    txt(s, "Three tools, three jobs", { x: px + 0.35, y: 2.2, w: pw - 0.7, h: 0.8, fontSize: 20, bold: true, color: C.background1 });
    [["LangChain", "Compose the steps"], ["LangGraph", "Orchestrate the flow"], ["Langfuse", "Observe and improve"]].forEach(([a, b], i) => {
      const y = 3.2 + i * 1.1;
      s.addShape(pres.ShapeType.roundRect, { x: px + 0.35, y, w: pw - 0.7, h: 0.9, rectRadius: 0.1, fill: { color: C.background1 }, line: { color: C.background1, width: 0 }, objectName: name("pill") });
      txt(s, [{ text: a, options: { bold: true, fontSize: 18, breakLine: true } }, { text: b, options: { fontSize: 14, color: C.accent4 } }],
        { x: px + 0.6, y, w: pw - 1.2, h: 0.9, valign: "middle" });
    });
  }

  // 4 -- stack at a glance
  {
    const s = content("Why these tools", "THE STACK", "The stack at a glance",
      "LangChain gives you the parts, LangGraph decides which part runs next, Langfuse records what happened. They share one callback mechanism, so tracing needs one line.");
    const cols = [
      ["FaCubes", "LangChain", "Components", ["Model-agnostic chat models", "Prompt templates and output parsers", "Retrievers and tool calling"]],
      ["FaProjectDiagram", "LangGraph", "Control flow", ["Nodes and edges over shared state", "Branches, loops and retries", "Pause, resume, human approval"]],
      ["FaEye", "Langfuse", "Observability", ["Traces for every LLM call", "Versioned prompts", "Datasets, evals and scores"]],
    ];
    const w = 3.85, g = 0.2915;
    cols.forEach(([ic, t, role, bl], i) => {
      const x = ML + i * (w + g), y = 1.95;
      box(s, x, y, w, 3.75);
      iconDot(s, ic, x + 0.3, y + 0.3, 0.62);
      txt(s, t, { x: x + 1.1, y: y + 0.28, w: w - 1.3, h: 0.4, fontSize: 24, bold: true, valign: "middle" });
      txt(s, role, { x: x + 1.1, y: y + 0.68, w: w - 1.3, h: 0.3, fontSize: 15, bold: true, color: C.accent1, valign: "middle" });
      txt(s, bl.map((b, j) => ({ text: b, options: { bullet: true, breakLine: j < bl.length - 1 } })), { x: x + 0.3, y: y + 1.45, w: w - 0.6, h: 2.2, fontSize: 17, paraSpaceAfter: 12 });
    });
    s.addShape(pres.ShapeType.roundRect, { x: ML, y: 5.95, w: CW, h: 0.8, rectRadius: 0.12, fill: { color: C.accent1 }, line: { color: C.accent1, width: 0 }, objectName: name("strip") });
    txt(s, "In our demo:  LangChain builds each step   ·   LangGraph decides the path   ·   Langfuse records every run", { x: ML + 0.3, y: 5.95, w: CW - 0.6, h: 0.8, fontSize: 17, bold: true, color: C.background1, valign: "middle" });
  }

  // 5 -- LangChain concepts
  pres.addSection({ title: "LangChain" });
  {
    const s = content("LangChain", "LANGCHAIN", "Core concepts",
      "These six pieces cover most apps. The key idea is the Runnable interface: every piece has invoke, stream and batch, so they compose with the pipe operator.");
    const items = [
      ["FaMicrochip", "Chat models", "One interface across providers. We call Gemini through a LiteLLM proxy."],
      ["FaFileAlt", "Prompt templates", "Reusable instructions with variables, easy to version."],
      ["FaListOl", "Output parsers", "Typed results with Pydantic structured output."],
      ["FaTools", "Tools", "Functions the model can call, like our order lookup."],
      ["FaSearch", "Retrievers", "Fetch relevant context for retrieval-augmented generation."],
      ["FaLayerGroup", "Runnables and LCEL", "Compose steps with prompt | model | parser."],
    ];
    const w = 3.85, g = 0.2915, h = 2.35;
    items.forEach(([ic, t, d], i) => tile(s, ML + (i % 3) * (w + g), 1.95 + Math.floor(i / 3) * (h + 0.25), w, h, ic, t, d));
  }

  // 6 -- LangChain in practice
  {
    const s = content("LangChain", "LANGCHAIN", "In practice: a typed intent router",
      "This is the intent router from the demo. The prompt comes from Langfuse, the model returns a validated IntentResult, and the whole thing is one composed chain. RAG and tool calling use the same building blocks.");
    code(s, [
      "class IntentResult(BaseModel):",
      '    intent: Literal["policy_question", "order_status",',
      '                    "refund_request", "human_request",',
      '                    "chitchat"]',
      "    order_id: Optional[str]",
      "    standalone_question: str",
      "",
      "classify_chain = (",
      '    prompt_template("support-classify")  # versioned',
      "    | llm.with_structured_output(IntentResult)",
      ")",
      "",
      'classify_chain.invoke({"transcript": text})',
    ], ML, 1.95, 7.1, 4.75, 14);
    const x = 8.0, w = W - ML - x;
    [["FaListOl", "Structured output", "The router returns a typed IntentResult, never free text."],
     ["FaSearch", "RAG", "A retriever over four policy documents feeds the answer chain."],
     ["FaTools", "Tool calling", "The model calls get_order_status and reads the result."]].forEach(([ic, t, d], i) => {
      const y = 1.95 + i * 1.65;
      box(s, x, y, w, 1.45);
      iconDot(s, ic, x + 0.25, y + 0.4, 0.62);
      txt(s, t, { x: x + 1.1, y: y + 0.2, w: w - 1.3, h: 0.35, fontSize: 18, bold: true });
      txt(s, d, { x: x + 1.1, y: y + 0.6, w: w - 1.3, h: 0.75, fontSize: 14 });
    });
  }

  // 7 -- LangGraph what/why
  pres.addSection({ title: "LangGraph" });
  {
    const s = content("LangGraph", "LANGGRAPH", "A graph of steps with shared state",
      "A chain is a straight line. Real agents branch and loop. LangGraph models the app as a state machine: nodes do work, edges say what runs next, and conditional edges choose a path from the current state.");
    const defs = [["State", "A typed dict passed between nodes"], ["Nodes", "Python functions that do the work"], ["Edges", "What runs next"], ["Conditional edges", "Choose the next node from the state"]];
    defs.forEach(([a, b], i) => {
      const y = 1.95 + i * 1.18;
      box(s, ML, y, 5.6, 1.0);
      txt(s, a, { x: ML + 0.3, y: y + 0.12, w: 5.0, h: 0.38, fontSize: 18, bold: true, color: C.accent2 });
      txt(s, b, { x: ML + 0.3, y: y + 0.52, w: 5.0, h: 0.35, fontSize: 14 });
    });
    // mini graph (right)
    const gx = 6.9;
    s.addShape(pres.ShapeType.roundRect, { x: gx, y: 1.95, w: 5.83, h: 4.75, rectRadius: 0.15, fill: { color: C.background1 }, line: { color: C.accent6, width: 1.25 }, objectName: name("graph-frame") });
    const mid = gx + 5.83 / 2;
    chip(s, "START", mid - 0.7, 2.15, 1.4, 0.45, { dark: true, fs: 13 });
    chip(s, "classify", mid - 0.9, 3.0, 1.8, 0.55, { fs: 15 });
    arrow(s, mid, 2.6, mid, 2.98);
    const cw7 = 1.6, bx = [gx + 0.25, mid - cw7 / 2, gx + 5.83 - 0.25 - cw7];
    const subs = ["retry loop", "tool loop", "pauses for approval"];
    ["Policy RAG", "Order agent", "Refund flow"].forEach((t, i) => {
      chip(s, t, bx[i], 4.1, cw7, 0.8, { fs: 14, sub: subs[i] });
      arrow(s, mid, 3.55, bx[i] + cw7 / 2, 4.08);
      s.addShape(pres.ShapeType.line, { x: bx[i] + cw7 / 2, y: 4.9, w: 0, h: 0.4, line: { color: C.accent3, width: 1.5 }, objectName: name("line") });
    });
    s.addShape(pres.ShapeType.line, { x: bx[0] + cw7 / 2, y: 5.3, w: bx[2] - bx[0], h: 0, line: { color: C.accent3, width: 1.5 }, objectName: name("line") });
    arrow(s, mid, 5.3, mid, 5.55, { color: C.accent3 });
    chip(s, "END", mid - 0.7, 5.57, 1.4, 0.45, { dark: true, fs: 13 });
    txt(s, "A conditional edge picks the branch from state", { x: gx + 0.3, y: 6.1, w: 5.2, h: 0.35, fontSize: 12, color: C.accent4, align: "center" });
  }

  // 8 -- capabilities
  {
    const s = content("LangGraph", "LANGGRAPH", "What the graph gives you",
      "These four are the reasons to reach for LangGraph. In the demo we use checkpointing and interrupt for the refund approval, and streaming to show progress in the CLI.");
    const items = [
      ["FaSave", "Checkpointing", "State is saved at every step, so any thread can resume."],
      ["FaUserCheck", "Human-in-the-loop", "interrupt() pauses for a person, then resumes."],
      ["FaStream", "Streaming", "Stream node updates and tokens to your UI."],
      ["FaSitemap", "Multi-agent", "Supervisors and sub-graphs for larger systems."],
    ];
    const w = 3.5, g = 0.25, h = 2.3;
    items.forEach(([ic, t, d], i) => tile(s, ML + (i % 2) * (w + g), 1.95 + Math.floor(i / 2) * (h + 0.25), w, h, ic, t, d, { tfs: 18, dfs: 14 }));
    const x = ML + 2 * w + 2 * g;
    code(s, [
      "def refund_approval(state):",
      "    decision = interrupt({",
      '        "order_id": "1001",',
      '        "amount": 49.99,',
      "    })",
      '    return {"approval": decision}',
      "",
      "# later: resume the same thread",
      "graph.invoke(",
      '    Command(resume={"approved": True}),',
      "    config)",
    ], x, 1.95, W - ML - x, 3.3, 12);
    box(s, x, 5.4, W - ML - x, 1.4);
    txt(s, [{ text: "Pause and resume", options: { bold: true, fontSize: 15, color: C.accent2, breakLine: true } },
      { text: "interrupt() saves state and stops the run. Command(resume=...) continues the same thread.", options: { fontSize: 13 } }],
    { x: x + 0.25, y: 5.4, w: W - ML - x - 0.5, h: 1.4, valign: "middle" });
  }

  // 9 -- comparison table
  {
    const s = content("LangGraph", "LANGCHAIN VS LANGGRAPH", "When to use which",
      "They are not competitors. LangChain is the parts catalog; LangGraph is the wiring diagram. Use LangChain components inside LangGraph nodes.");
    const hd = (t) => ({ text: t, options: { bold: true, color: "FFFFFF", fill: { color: BLUE }, fontSize: 16, valign: "middle" } });
    const lab = (t) => ({ text: t, options: { bold: true, color: INK, fill: { color: TINT }, fontSize: 15, valign: "middle" } });
    const cell = (t) => ({ text: t, options: { color: INK, fontSize: 15, valign: "middle" } });
    const rows = [
      [hd(""), hd("LangChain"), hd("LangGraph")],
      [lab("Main job"), cell("Build individual steps"), cell("Control how steps connect")],
      [lab("Flow"), cell("Linear chains: A | B | C"), cell("Branches, loops and retries")],
      [lab("State"), cell("Passed along the chain"), cell("Shared typed state with checkpoints")],
      [lab("Human approval"), cell("Not built in"), cell("interrupt() and resume")],
      [lab("Best for"), cell("Single calls, RAG, extraction"), cell("Agents and multi-step workflows")],
    ];
    s.addTable(rows, { x: ML, y: 1.95, w: CW, colW: [2.6, 4.77, 4.77], rowH: 0.62, border: { type: "solid", pt: 0.75, color: EDGE }, margin: [0.05, 0.15, 0.05, 0.15], objectName: "comparison-table" });
    s.addShape(pres.ShapeType.roundRect, { x: ML, y: 5.95, w: CW, h: 0.8, rectRadius: 0.12, fill: { color: C.accent1 }, line: { color: C.accent1, width: 0 }, objectName: name("strip") });
    txt(s, "Rule of thumb: use LangChain components inside LangGraph nodes", { x: ML + 0.3, y: 5.95, w: CW - 0.6, h: 0.8, fontSize: 18, bold: true, color: C.background1, valign: "middle" });
  }

  // 10 -- Langfuse what/why
  pres.addSection({ title: "Langfuse" });
  {
    const s = content("Langfuse", "LANGFUSE", "See what your LLM app is really doing",
      "Langfuse is an open-source LLM engineering platform. You can run it yourself with Docker or use the cloud version. Integrating with LangChain or LangGraph is a callback handler.");
    txt(s, [
      { text: "Open-source LLM engineering platform", options: { bullet: true, breakLine: true } },
      { text: "Self-host with Docker or use Langfuse Cloud", options: { bullet: true, breakLine: true } },
      { text: "One callback handler adds tracing to LangChain and LangGraph", options: { bullet: true } },
    ], { x: ML, y: 1.95, w: 6.2, h: 1.9, fontSize: 18, paraSpaceAfter: 12 });
    code(s, [
      "from langfuse.langchain import CallbackHandler",
      "",
      "handler = CallbackHandler()",
      "graph.invoke(inputs,",
      '    config={"callbacks": [handler]})',
    ], ML, 4.0, 6.2, 2.25, 14);
    // loop diagram (right)
    const gx = 7.2, gw = W - ML - gx;
    box(s, gx, 1.95, gw, 4.3);
    const steps = [["FaEye", "Observe", "Traces, sessions, cost"], ["FaFlask", "Evaluate", "Datasets, judges, feedback"], ["FaRocket", "Improve", "Edit prompts, compare runs"]];
    steps.forEach(([ic, t, d], i) => {
      const y = 2.2 + i * 1.3;
      s.addShape(pres.ShapeType.roundRect, { x: gx + 0.3, y, w: gw - 0.6, h: 1.05, rectRadius: 0.1, fill: { color: C.background1 }, line: { color: C.background1, width: 0 }, objectName: name("step") });
      iconDot(s, ic, gx + 0.5, y + 0.2, 0.62);
      txt(s, t, { x: gx + 1.35, y: y + 0.17, w: gw - 1.9, h: 0.35, fontSize: 18, bold: true });
      txt(s, d, { x: gx + 1.35, y: y + 0.58, w: gw - 1.9, h: 0.3, fontSize: 13, color: C.accent4 });
      if (i < 2) arrow(s, gx + gw / 2, y + 1.05, gx + gw / 2, y + 1.3, { color: C.accent1 });
    });
    txt(s, "A loop you repeat on every release", { x: gx + 0.3, y: 6.35, w: gw - 0.6, h: 0.3, fontSize: 12, color: C.accent4, align: "center" });
  }

  // 11 -- features
  {
    const s = content("Langfuse", "LANGFUSE", "Features we use in the demo",
      "Every one of these is in the demo: traces for each turn, sessions for a whole conversation, prompts fetched from Langfuse, a 12-question dataset with experiments, and scores from both an LLM judge and user feedback.");
    const items = [
      ["FaProjectDiagram", "Tracing", "Nested spans for every chain, tool and LLM call."],
      ["FaUsers", "Sessions and users", "Group a conversation. Filter by user."],
      ["FaFileAlt", "Prompt management", "Versions and labels. No redeploy to change a prompt."],
      ["FaFlask", "Datasets and experiments", "Run a test set against any prompt or model."],
      ["FaClipboardCheck", "Scores and evals", "LLM-as-judge, user feedback and custom metrics."],
      ["FaDollarSign", "Cost and latency", "Tokens, cost and timing for every step."],
    ];
    const w = 3.85, g = 0.2915, h = 2.35;
    items.forEach(([ic, t, d], i) => tile(s, ML + (i % 3) * (w + g), 1.95 + Math.floor(i / 3) * (h + 0.25), w, h, ic, t, d));
  }

  // 12 -- self-hosting architecture
  {
    const s = content("Langfuse", "LANGFUSE", "Self-hosting: what runs in Docker",
      "Our local compose file runs seven containers; the diagram leaves out the optional AI gateway. The web container takes traces from your app and serves the UI. Events go through Redis to the worker, which writes to ClickHouse. Postgres holds users, prompts and datasets. MinIO holds raw events. Plan for 2 to 3 GB of RAM.");
    // dashed container
    s.addShape(pres.ShapeType.roundRect, { x: 3.5, y: 1.85, w: W - ML - 3.5, h: 4.35, rectRadius: 0.15, fill: { color: C.background1 }, line: { color: C.accent1, width: 1.25, dashType: "dash" }, objectName: name("docker-frame") });
    txt(s, "Docker Compose", { x: 3.75, y: 1.97, w: 3, h: 0.3, fontSize: 13, bold: true, color: C.accent1 });
    // app (outside the frame), aligned with the web service
    chip(s, "Your app", ML, 2.5, 2.0, 1.1, { dark: true, sub: "Langfuse SDK", fs: 16 });
    arrow(s, ML + 2.0, 3.05, 3.83, 3.05, { color: C.accent1 });
    txt(s, "traces", { x: 2.65, y: 2.72, w: 0.85, h: 0.25, fontSize: 11, color: C.accent4, align: "center" });
    // services
    chip(s, "langfuse-web", 3.85, 2.5, 2.5, 1.1, { sub: "UI + ingestion API", fs: 16 });
    chip(s, "langfuse-worker", 7.3, 2.5, 2.5, 1.1, { sub: "processes queued events", fs: 16 });
    arrow(s, 6.35, 3.05, 7.28, 3.05, { color: C.accent1 });
    txt(s, "via Redis", { x: 6.35, y: 2.72, w: 0.95, h: 0.25, fontSize: 11, color: C.accent4, align: "center" });
    // stores
    txt(s, "Data stores", { x: 3.75, y: 4.1, w: 1.2, h: 0.3, fontSize: 13, bold: true, color: C.accent1 });
    const stores = [["Postgres", "users, prompts, datasets"], ["Redis", "ingestion queue"], ["ClickHouse", "traces and scores"], ["MinIO", "raw events, media"]];
    stores.forEach(([a, b], i) => chip(s, a, 3.75 + i * 2.25, 4.5, 2.05, 1.2, { sub: b, fs: 16 }));
    arrow(s, 5.1, 3.6, 5.1, 4.48, { color: C.accent3 });
    arrow(s, 8.55, 3.6, 8.55, 4.48, { color: C.accent3 });
    // footer note
    s.addShape(pres.ShapeType.roundRect, { x: ML, y: 6.4, w: CW, h: 0.45, rectRadius: 0.1, fill: { color: C.background2 }, line: { color: C.background2, width: 0 }, objectName: name("note") });
    txt(s, "docker compose up -d   ·   about 2-3 GB RAM   ·   UI on localhost:3100   ·   keys can be created automatically on first start", { x: ML + 0.25, y: 6.4, w: CW - 0.5, h: 0.45, fontSize: 13, valign: "middle", color: C.text1 });
  }

  // 13 -- demo use case
  pres.addSection({ title: "Demo" });
  {
    const s = content("Demo", "LIVE DEMO", "VoltKart support assistant",
      "A customer support agent for a fictional electronics store. Four kinds of requests, four different paths through the graph. Everything is traced in Langfuse.");
    txt(s, "A support agent for a fictional electronics store. It answers policy questions, tracks orders, and processes refunds with a human in the loop.",
      { x: ML, y: 1.95, w: 4.7, h: 2.2, fontSize: 18 });
    [["FaSearch", "Knowledge base", "4 policy documents"], ["FaTools", "Order system", "5 mock orders"], ["FaMicrochip", "Model", "Gemini via LiteLLM"]].forEach(([ic, a, b], i) => {
      const y = 4.0 + i * 0.9;
      iconDot(s, ic, ML, y, 0.55);
      txt(s, [{ text: a, options: { bold: true, fontSize: 15, breakLine: true } }, { text: b, options: { fontSize: 13, color: C.accent4 } }], { x: ML + 0.75, y, w: 3.8, h: 0.55, valign: "middle" });
    });
    const x = 5.8, w = W - ML - x;
    const ex = [["What's your return policy?", "Policy RAG", "Answer from the docs"], ["Where is order 1002?", "Order agent", "Tool call, tracking number"], ["I want a refund for order 1001", "Refund flow", "Rules, then human approval"], ["I want to talk to a person", "Escalate", "Ticket number"]];
    ex.forEach(([q, route, out], i) => {
      const y = 1.95 + i * 1.2;
      s.addShape(pres.ShapeType.roundRect, { x, y, w: 3.7, h: 1.0, rectRadius: 0.15, fill: { color: C.background2 }, line: { color: C.background2, width: 0 }, objectName: name("bubble") });
      txt(s, q, { x: x + 0.25, y, w: 3.2, h: 1.0, fontSize: 15, valign: "middle" });
      arrow(s, x + 3.7, y + 0.5, x + 4.1, y + 0.5, { color: C.accent1 });
      s.addShape(pres.ShapeType.roundRect, { x: x + 4.1, y, w: w - 4.1, h: 1.0, rectRadius: 0.15, fill: { color: C.accent1 }, line: { color: C.accent1, width: 0 }, objectName: name("route") });
      txt(s, [{ text: route, options: { bold: true, fontSize: 15, breakLine: true } }, { text: out, options: { fontSize: 12 } }], { x: x + 4.3, y, w: w - 4.5, h: 1.0, color: C.background1, valign: "middle" });
    });
  }

  // 14 -- architecture diagram
  {
    const s = content("Demo", "ARCHITECTURE", "Architecture of the support agent",
      "Top to bottom: the customer talks to a CLI; the CLI runs the LangGraph workflow; each node uses LangChain building blocks; model calls go through a LiteLLM proxy; every run is traced to Langfuse and prompts are fetched from it.");
    // top row
    chip(s, "Customer", ML, 1.8, 1.8, 0.62, { fs: 15 });
    arrow(s, ML + 1.8, 2.11, 3.0, 2.11);
    chip(s, "Chat CLI + runner", 3.0, 1.8, 3.2, 0.62, { fs: 15 });
    arrow(s, 4.6, 2.42, 4.6, 2.72);
    // LangGraph container
    box(s, ML, 2.74, CW, 1.4, { shape: { fill: { color: C.background2 } } });
    txt(s, "LangGraph workflow", { x: ML + 0.25, y: 2.8, w: 3, h: 0.3, fontSize: 14, bold: true, color: C.accent2 });
    const g = ["classify", "Policy RAG", "Order agent", "Refund flow", "Escalate"];
    const cw = 2.1, gap = 0.2575;
    g.forEach((t, i) => chip(s, t, ML + 0.3 + i * (cw + gap), 3.28, cw, 0.62, { fs: 15 }));
    arrow(s, 6.2, 4.14, 6.2, 4.42);
    // LangChain container
    box(s, ML, 4.44, CW, 1.2, { shape: { fill: { color: C.background2 } } });
    txt(s, "LangChain building blocks", { x: ML + 0.25, y: 4.5, w: 4, h: 0.3, fontSize: 14, bold: true, color: C.accent2 });
    const lc = ["LLM chains", "Prompts", "Retriever", "Tools"];
    const lw = 2.7, lg = 0.2433;
    lc.forEach((t, i) => chip(s, t, ML + 0.3 + i * (lw + lg), 4.9, lw, 0.55, { fs: 15 }));
    // model + langfuse
    const llmX = ML + 0.3 + 1.35;
    arrow(s, llmX, 5.45, llmX, 5.88, { color: C.accent1 });
    txt(s, "model calls", { x: llmX + 0.1, y: 5.52, w: 1.2, h: 0.3, fontSize: 11, color: C.accent4 });
    chip(s, "LiteLLM proxy", ML, 5.9, 3.2, 0.85, { sub: "Gemini 3.5 Flash", dark: true, fs: 15 });
    const lfx = 4.35, lfw = W - ML - lfx;
    box(s, lfx, 5.9, lfw, 0.9, { shape: { fill: { color: C.background2 } } });
    txt(s, "Langfuse", { x: lfx + 0.2, y: 5.95, w: 1.6, h: 0.3, fontSize: 14, bold: true, color: C.accent2 });
    ["Traces", "Prompts", "Datasets", "Scores"].forEach((t, i) => chip(s, t, lfx + 0.25 + i * 1.92, 6.27, 1.75, 0.42, { fs: 13 }));
    arrow(s, 8.3, 5.64, 8.3, 5.9, { color: C.accent1 });
    txt(s, "traces", { x: 8.4, y: 5.66, w: 0.9, h: 0.25, fontSize: 11, color: C.accent4 });
    arrow(s, 10.9, 5.9, 10.9, 5.64, { color: C.accent1 });
    txt(s, "prompts", { x: 11.0, y: 5.66, w: 1.0, h: 0.25, fontSize: 11, color: C.accent4 });
  }

  // 15 -- workflow paths
  {
    const s = content("Demo", "LANGGRAPH WORKFLOW", "One router, four paths",
      "classify returns one of five intents. Policy questions go through retrieve, grade and generate, with a rewrite loop if retrieval was poor. Orders use a tool loop. Refunds run rules in code, then an interrupt. Escalate and chitchat are single steps.");
    chip(s, "classify  ·  intent router", W / 2 - 1.9, 1.85, 3.8, 0.55, { dark: true, fs: 16 });
    const w = 2.85, gap = 0.2443;
    const paths = [
      ["Policy RAG", ["retrieve", "grade", "generate"], "Not relevant? rewrite and retry (max 2), then escalate."],
      ["Order agent", ["order_agent", "order_tools", "order_agent"], "The model calls get_order_status, then answers."],
      ["Refund flow", ["refund_check", "refund_approval", "refund_finalize"], "Rules in code. interrupt() waits for a human."],
      ["Escalate", ["escalate", "chitchat"], "Ticket number for humans; polite redirect for off-topic."],
    ];
    paths.forEach(([t, steps, note], i) => {
      const x = ML + i * (w + gap), y = 2.9;
      arrow(s, W / 2, 2.4, x + w / 2, 2.88, { color: C.accent1 });
      box(s, x, y, w, 3.55);
      txt(s, t, { x: x + 0.25, y: y + 0.18, w: w - 0.5, h: 0.4, fontSize: 18, bold: true, color: C.accent2 });
      steps.forEach((st, j) => {
        chip(s, st, x + 0.25, y + 0.75 + j * 0.62, w - 0.5, 0.46, { fs: 13 });
      });
      txt(s, note, { x: x + 0.25, y: y + 0.75 + steps.length * 0.62 + 0.1, w: w - 0.5, h: 3.55 - (0.75 + steps.length * 0.62 + 0.1) - 0.15, fontSize: 13, color: C.accent4 });
    });
    txt(s, "Intents:  policy_question  ·  order_status  ·  refund_request  ·  human_request  ·  chitchat", { x: ML, y: 6.6, w: CW, h: 0.3, fontSize: 12, color: C.accent4, align: "center" });
  }

  // 15b -- functional flow: where LangGraph and LangChain act in each path
  {
    const s = content("Demo", "FUNCTIONAL FLOW", "Where LangGraph and LangChain act in each path",
      "Every node in the graph is a LangGraph node, shown as the dark strip. When a light strip sits under it, that node runs a LangChain piece: a chain, the BM25 retriever, or a tool. White boxes are plain Python with no model, like the refund rules and issuing the refund. Policy: retrieve, grade, generate, with a rewrite loop and escalate when retries run out. Order: the model calls a tool, the tool node runs it, and the loop repeats until the model answers. Refund: the first run pauses at the interrupt and saves a checkpoint; the second run resumes the same thread with the human's decision.");
    const LG = "0B5C94", LC = "6CC0F2", WHITE = "FFFFFF";
    const strip = (x, y, w, h, fill, line) => s.addShape(pres.ShapeType.rect, {
      x, y, w, h, fill: { color: fill }, line: { color: line || fill, width: 0.75 }, objectName: name("strip") });
    const dual = (x, y, w, top, bottom) => {
      strip(x, y, w, 0.34, LG);
      strip(x, y + 0.34, w, 0.3, LC);
      txt(s, top, { x, y, w, h: 0.34, fontSize: 12, bold: true, color: WHITE, align: "center", valign: "middle" });
      txt(s, bottom, { x, y: y + 0.34, w, h: 0.3, fontSize: 10.5, color: INK, align: "center", valign: "middle" });
    };
    const single = (x, y, w, top, sub, kind) => {
      const lg = kind === "lg";
      strip(x, y, w, 0.64, lg ? LG : WHITE, lg ? LG : GRAY);
      txt(s, [{ text: top, options: { bold: true, fontSize: 12, breakLine: true } }, { text: sub, options: { fontSize: 10.5 } }],
        { x, y, w, h: 0.64, align: "center", valign: "middle", color: lg ? WHITE : INK });
    };
    const panelTitle = (x, y, t) => txt(s, t, { x: x + 0.25, y: y + 0.1, w: 4, h: 0.32, fontSize: 15, bold: true, color: C.accent2 });
    const AC = C.accent1;

    // Policy panel
    const p1x = ML, p1y = 1.85;
    box(s, p1x, p1y, 5.95, 2.45);
    panelTitle(p1x, p1y, "Policy path");
    const r1 = p1y + 0.55, r2 = p1y + 1.5;
    dual(1.0, r1, 1.5, "retrieve", "BM25Retriever");
    dual(2.85, r1, 1.5, "grade", "grade chain");
    dual(4.7, r1, 1.5, "generate", "answer chain");
    dual(2.85, r2, 1.5, "rewrite", "rewrite chain");
    single(4.7, r2, 1.5, "escalate", "retries failed", "py");
    arrow(s, 2.5, r1 + 0.32, 2.85, r1 + 0.32, { color: AC });
    arrow(s, 4.35, r1 + 0.32, 4.7, r1 + 0.32, { color: AC });
    arrow(s, 3.6, r1 + 0.64, 3.6, r2, { color: AC });
    arrow(s, 2.85, r2 + 0.32, 1.75, r2 + 0.32, { color: AC, noHead: true });
    arrow(s, 1.75, r2 + 0.32, 1.75, r1 + 0.64, { color: AC });
    arrow(s, 4.2, r1 + 0.64, 5.45, r2, { color: AC });
    txt(s, "Grade check is a LangGraph edge: pass, retry twice, then escalate.", { x: p1x + 0.25, y: 4.0, w: 5.5, h: 0.25, fontSize: 10.5, color: C.accent4 });

    // Order panel
    const p2x = 6.78, p2y = 1.85;
    box(s, p2x, p2y, 5.95, 2.45);
    panelTitle(p2x, p2y, "Order path");
    dual(7.18, r1, 1.6, "order_agent", "LLM + tools");
    dual(9.48, r1, 1.6, "order_tools", "@tool function");
    arrow(s, 8.78, r1 + 0.18, 9.48, r1 + 0.18, { color: AC });
    arrow(s, 9.48, r1 + 0.46, 8.78, r1 + 0.46, { color: AC });
    single(7.18, r2, 1.6, "Answer", "no tool call", "py");
    arrow(s, 7.98, r1 + 0.64, 7.98, r2, { color: AC });
    txt(s, "Tool check is a LangGraph edge: a tool call loops to order_tools, otherwise the answer is returned.",
      { x: 9.0, y: r2, w: 3.55, h: 0.64, fontSize: 11, color: C.accent4, valign: "middle" });

    // Refund panel
    const p3x = ML, p3y = 4.43;
    box(s, p3x, p3y, 5.95, 2.42);
    panelTitle(p3x, p3y, "Refund path");
    const q1 = p3y + 0.5, q2 = p3y + 1.45;
    txt(s, "run 1", { x: p3x + 0.25, y: q1, w: 0.7, h: 0.64, fontSize: 10.5, color: C.accent4, valign: "middle" });
    txt(s, "run 2", { x: p3x + 0.25, y: q2, w: 0.7, h: 0.64, fontSize: 10.5, color: C.accent4, valign: "middle" });
    single(1.55, q1, 1.4, "refund_check", "rules in code", "py");
    single(3.25, q1, 1.4, "approval", "interrupt()", "lg");
    single(4.95, q1, 1.4, "Checkpoint", "state saved", "lg");
    single(1.55, q2, 1.4, "Human", "y or n in CLI", "py");
    single(3.25, q2, 1.4, "Resume", "Command()", "lg");
    single(4.95, q2, 1.4, "finalize", "issue refund", "py");
    arrow(s, 2.95, q1 + 0.32, 3.25, q1 + 0.32, { color: AC });
    arrow(s, 4.65, q1 + 0.32, 4.95, q1 + 0.32, { color: AC });
    arrow(s, 2.95, q2 + 0.32, 3.25, q2 + 0.32, { color: AC });
    arrow(s, 4.65, q2 + 0.32, 4.95, q2 + 0.32, { color: AC });
    arrow(s, 5.65, q1 + 0.64, 5.65, q1 + 0.79, { color: AC, noHead: true, dash: "dash" });
    arrow(s, 5.65, q1 + 0.79, 2.25, q1 + 0.79, { color: AC, noHead: true, dash: "dash" });
    arrow(s, 2.25, q1 + 0.79, 2.25, q2, { color: AC, dash: "dash" });

    // Other paths and legend
    const p4x = 6.78, p4y = 4.43;
    box(s, p4x, p4y, 5.95, 2.42);
    panelTitle(p4x, p4y, "Other paths");
    single(7.18, q1, 1.6, "escalate", "ticket number", "py");
    dual(9.1, q1, 1.6, "chitchat", "chat chain");
    [[LG, "LangGraph: a node, an edge or a checkpoint"],
     [LC, "LangChain: a chain, retriever or tool inside the node"],
     [WHITE, "Plain Python: rules and side effects, no model"]].forEach(([col, label], i) => {
      const ly = 5.78 + i * 0.32;
      strip(7.18, ly + 0.03, 0.2, 0.2, col, col === WHITE ? GRAY : col);
      txt(s, label, { x: 7.5, y: ly, w: 5.0, h: 0.26, fontSize: 11, color: INK, valign: "middle" });
    });
  }

  // 16 -- human approval
  {
    const s = content("Demo", "HUMAN-IN-THE-LOOP", "A refund pauses for approval",
      "Walk through the five steps. The key point: the graph really stops. State is checkpointed, and when the human answers, the same thread resumes. Nothing before the pause runs twice, and the refund is issued only after approval. The screenshot is the Langfuse trace of that run.");
    const steps = [
      ["Customer asks", "\"I want a refund for order 1001\""],
      ["Code checks eligibility", "Delivered 7 days ago, inside the 30-day window"],
      ["interrupt() pauses the graph", "State is checkpointed"],
      ["Human approves", "Approve or reject in the CLI"],
      ["Graph resumes", "Refund issued, reference returned"],
    ];
    steps.forEach(([a, b], i) => {
      const y = 1.95 + i * 0.97;
      numDot(s, i + 1, ML, y + 0.1);
      if (i < 4) arrow(s, ML + 0.275, y + 0.65, ML + 0.275, y + 1.07, { color: C.accent3 });
      txt(s, a, { x: ML + 0.8, y, w: 4.6, h: 0.4, fontSize: 17, bold: true, valign: "middle" });
      txt(s, b, { x: ML + 0.8, y: y + 0.4, w: 4.6, h: 0.35, fontSize: 13, color: C.accent4 });
    });
    shotOrPlaceholder(s, "trace_refund.png", 6.1, 2.01, 4.1, 4.585, "Langfuse trace tree of the refund flow: classify, refund_check and refund_approval in the first run, then refund_approval and refund_finalize in the resumed run", "Langfuse refund trace");
    const ax = 10.45, aw = W - ML - ax;
    [["Run 1", "classify and refund_check, then refund_approval pauses the graph", 1.95],
      ["Run 2", "The same thread resumes: refund_approval, then refund_finalize", 3.8]].forEach(([a, b, y]) => {
      box(s, ax, y, aw, 1.7);
      txt(s, [{ text: a, options: { bold: true, fontSize: 15, color: C.accent2, breakLine: true } }, { text: b, options: { fontSize: 13 } }], { x: ax + 0.2, y: y + 0.15, w: aw - 0.4, h: 1.3 });
    });
    box(s, ax, 5.65, aw, 0.95, { shape: { fill: { color: C.accent1 }, line: { color: C.accent1, width: 0 } } });
    txt(s, "Only the step with a side effect needs a person's yes.", { x: ax + 0.2, y: 5.65, w: aw - 0.4, h: 0.95, fontSize: 13, bold: true, color: C.background1, valign: "middle" });
  }

  // 17 -- observability in action (screenshot + eval chart)
  {
    const rows = readJson("eval_results.json", []);
    const n = rows.length || 12;
    const avgC = rows.length ? rows.reduce((a, r) => a + (r.correctness || 0), 0) / rows.length : 0.83;
    const acc = rows.length ? rows.reduce((a, r) => a + (r.route_accuracy || 0), 0) / rows.length : 1;
    const s = content("Demo", "OBSERVABILITY IN ACTION", "Traces and evals in Langfuse",
      "Left: one policy question as a trace. You can see classify, retrieve, grade and generate as nested spans with their own latency and tokens. Right: the 12-question regression set scored for routing and for answer quality by an LLM judge. Change a prompt, rerun, and compare. In this run one refund question scored lower than the rest. That is exactly the kind of item you would open in Langfuse to see why. The LLM judge varies a little between runs, so compare runs rather than trusting a single number.");
    shotOrPlaceholder(s, "trace_policy.png", ML + 0.06, 2.01, 3.85, 4.306, "Langfuse trace tree of a policy question showing classify, retrieve and grade as nested spans with latency and tokens", "Langfuse policy trace");
    const tx = 4.8, tw = 2.0;
    [["classify", "5.7 s", "LLM call"], ["retrieve", "0.1 s", "BM25 search"], ["grade", "3.9 s", "LLM call"], ["End to end", "15.4 s", "about 2k tokens"]].forEach(([a, v, d], i) => {
      const y = 1.95 + i * 1.1;
      box(s, tx, y, tw, 0.95);
      txt(s, [{ text: v, options: { bold: true, fontSize: 20, color: C.accent1, breakLine: true } }, { text: a + "  ·  " + d, options: { fontSize: 12 } }], { x: tx + 0.2, y, w: tw - 0.35, h: 0.95, valign: "middle" });
    });
    // stats
    const sx = 7.2, sw = W - ML - sx;
    [[String(n), "eval questions"], [Math.round(acc * 100) + "%", "routing accuracy"], [avgC.toFixed(2), "avg correctness"]].forEach(([v, l], i) => {
      const w = (sw - 0.4) / 3, x = sx + i * (w + 0.2);
      box(s, x, 1.95, w, 1.2);
      txt(s, v, { x, y: 2.0, w, h: 0.7, fontSize: 32, bold: true, color: C.accent1, align: "center", valign: "middle" });
      txt(s, l, { x, y: 2.7, w, h: 0.35, fontSize: 12, color: C.text1, align: "center", valign: "middle" });
    });
    if (rows.length) {
      const labels = rows.map((r) => (r.category || "item").replace(/_/g, " "));
      const seen = {};
      const lbl = labels.map((l) => { seen[l] = (seen[l] || 0) + 1; return labels.filter((x) => x === l).length > 1 ? `${l} ${seen[l]}` : l; });
      s.addChart(pres.charts.BAR, [{ name: "Correctness", labels: lbl, values: rows.map((r) => Math.round((r.correctness || 0) * 100) / 100) }], {
        x: sx, y: 3.3, w: sw, h: 3.55, barDir: "bar", chartColors: [BLUE], barGapWidthPct: 40,
        showTitle: true, title: "Answer correctness by question (LLM judge, 0-1)", titleFontSize: 13, titleColor: INK, titleFontFace: "+mn-lt",
        showValue: true, dataLabelFormatCode: "0.0", dataLabelFontSize: 11, dataLabelColor: INK, dataLabelFontFace: "+mn-lt", dataLabelPosition: "outEnd",
        catAxisLabelFontSize: 11, catAxisLabelColor: INK, catAxisLabelFontFace: "+mn-lt", catAxisOrientation: "maxMin",
        valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 1.15, valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: false,
      });
    } else {
      box(s, sx, 3.3, sw, 3.55);
      txt(s, "Eval chart slot", { x: sx, y: 3.3, w: sw, h: 3.55, align: "center", valign: "middle", color: C.accent4 });
    }
  }

  // 18 -- lessons
  pres.addSection({ title: "Wrap-up" });
  {
    const s = content("Wrap-up", "WRAP-UP", "Lessons learned",
      "Six practices we followed in the demo. The first two are the most important: keep rules in code and put a human in front of side effects.");
    const items = [
      ["FaBalanceScale", "Rules in code, language in the model", "Refund eligibility is plain code. The model can't be talked into a refund."],
      ["FaUserCheck", "Humans before side effects", "interrupt() before anything irreversible, like issuing a refund."],
      ["FaListOl", "Type your outputs", "Pydantic structured output makes routing reliable."],
      ["FaSyncAlt", "Retry before giving up", "Grade, rewrite, retry, then escalate with a ticket."],
      ["FaFileAlt", "Version prompts outside the code", "Change a prompt in Langfuse with no redeploy."],
      ["FaChartLine", "Trace and evaluate from day one", "A dataset turns every prompt change into a measurable comparison."],
    ];
    const w = 5.95, h = 1.45, gx = 0.233;
    items.forEach(([ic, t, d], i) => {
      const x = ML + (i % 2) * (w + gx), y = 1.95 + Math.floor(i / 2) * (h + 0.2);
      box(s, x, y, w, h);
      iconDot(s, ic, x + 0.25, y + 0.42, 0.62);
      txt(s, t, { x: x + 1.1, y: y + 0.2, w: w - 1.35, h: 0.4, fontSize: 17, bold: true });
      txt(s, d, { x: x + 1.1, y: y + 0.65, w: w - 1.35, h: 0.7, fontSize: 14 });
    });
  }

  // 19 -- next steps + Q&A
  {
    const s = content("Wrap-up", "NEXT STEPS", "Where to take it next",
      "Five ideas, roughly in order of value. Then open the floor for questions. Offer to share the repo.");
    const items = [
      ["FaDatabase", "Vector store", "Swap BM25 for embeddings with Chroma or FAISS."],
      ["FaSave", "Durable checkpoints", "Postgres or SQLite so a paused refund survives a restart."],
      ["FaSitemap", "Multi-agent supervisor", "Split research, drafting and review into sub-graphs."],
      ["FaClipboardCheck", "Online evals", "Run LLM judges on live traffic from Langfuse."],
      ["FaShieldAlt", "Guardrails", "PII masking and output checks on every trace."],
    ];
    items.forEach(([ic, t, d], i) => {
      const y = 1.95 + i * 0.96;
      box(s, ML, y, 7.4, 0.82);
      iconDot(s, ic, ML + 0.2, y + 0.11, 0.6);
      txt(s, t, { x: ML + 1.05, y: y + 0.08, w: 6.2, h: 0.32, fontSize: 16, bold: true });
      txt(s, d, { x: ML + 1.05, y: y + 0.43, w: 6.2, h: 0.3, fontSize: 13, color: C.accent4 });
    });
    const px = 8.5, pw = W - ML - px;
    s.addShape(pres.ShapeType.roundRect, { x: px, y: 1.95, w: pw, h: 4.7, rectRadius: 0.15, fill: { color: C.accent1 }, line: { color: C.accent1, width: 0 }, objectName: name("qa-panel") });
    iconDot(s, "FaCommentDotsBlue", px + pw / 2 - 0.4, 2.45, 0.8, C.background1);
    txt(s, "Questions?", { x: px, y: 3.5, w: pw, h: 0.8, fontSize: 36, bold: true, color: C.background1, align: "center", valign: "middle" });
    txt(s, "Demo code: support-assistant\nLangfuse UI: localhost:3100", { x: px + 0.3, y: 4.6, w: pw - 0.6, h: 1.0, fontSize: 14, color: C.background1, align: "center" });
  }

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);

  // Drop empty folder entries from the zip (they can break some cloud editors); keep file order.
  const JSZip = require("jszip");
  const src = await JSZip.loadAsync(fs.readFileSync(OUT));
  const dst = new JSZip();
  for (const n of Object.keys(src.files)) {
    if (!src.files[n].dir) dst.file(n, await src.files[n].async("nodebuffer"), { createFolders: false });
  }
  fs.writeFileSync(OUT, await dst.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }));
  console.log("wrote", OUT);
}
main().catch((e) => { console.error(e); process.exit(1); });
