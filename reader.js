"use strict";

window.MathJax = {
  startup: { typeset: false },
};

function addMath(md) {
  // Keep LaTeX out of Markdown's emphasis and backslash processing.
  md.inline.ruler.before("escape", "tex_inline", (state, silent) => {
    const start = state.pos;
    if (state.src[start] !== "$" || state.src[start + 1] === "$") return false;

    let end = state.src.indexOf("$", start + 1);
    while (end > start && state.src[end - 1] === "\\") {
      end = state.src.indexOf("$", end + 1);
    }
    if (end <= start + 1 || end >= state.posMax) return false;

    const tex = state.src.slice(start + 1, end);
    if (tex.includes("\n")) return false;
    if (!silent) state.push("tex_inline", "", 0).content = tex;
    state.pos = end + 1;
    return true;
  });

  md.block.ruler.before("fence", "tex_display", (state, start, end, silent) => {
    const line = (index) => state.src.slice(state.bMarks[index] + state.tShift[index], state.eMarks[index]).trim();
    if (line(start) !== "$$") return false;

    let closing = start + 1;
    while (closing < end && line(closing) !== "$$") closing += 1;
    if (closing === end) return false;
    if (silent) return true;

    state.push("tex_display", "", 0).content = state.getLines(start + 1, closing, state.blkIndent, false).trim();
    state.line = closing + 1;
    return true;
  }, { alt: ["paragraph"] });

  md.renderer.rules.tex_inline = (tokens, index) =>
    "\\(" + md.utils.escapeHtml(tokens[index].content) + "\\)";
  md.renderer.rules.tex_display = (tokens, index) =>
    '<div class="equation">\\[' + md.utils.escapeHtml(tokens[index].content) + '\\]</div>\n';
}

function buildToc(content, toc) {
  const supplemental = new Map([
    ["はじめに", "lesson-00"],
    ["参考文献と補足", "lesson-17"],
    ["数値例 A・B・C", "lesson-18"],
    ["付録・Pythonで再現する", "lesson-19"],
  ]);

  for (const heading of content.querySelectorAll("h2")) {
    const title = heading.textContent;
    const lecture = /^第(\d+)回/.exec(title);
    const id = lecture ? "lesson-" + lecture[1].padStart(2, "0") : supplemental.get(title);
    if (!id) continue;
    heading.id = id;

    const link = document.createElement("a");
    link.href = "#" + heading.id;
    link.textContent = title;
    toc.appendChild(link);
  }
}

window.addEventListener("DOMContentLoaded", async () => {
  const status = document.querySelector("#status");
  const content = document.querySelector("#content");
  document.querySelector("#print").addEventListener("click", () => window.print());

  try {
    const response = await fetch("./skt_cross_diffusion.md");
    if (!response.ok) throw new Error("HTTP " + response.status);
    const markdown = await response.text();
    content.innerHTML = window.markdownit().use(addMath).render(markdown);
    buildToc(content, document.querySelector("#toc"));
  } catch (error) {
    status.classList.add("error");
    status.textContent = "教材を表示できませんでした。上のリンクからMarkdown原稿を開けます。";
    console.error(error);
    return;
  }

  status.remove();
  const jumpToChapter = () => document.getElementById(location.hash.slice(1))?.scrollIntoView();
  jumpToChapter();
  try {
    await window.MathJax.startup.promise;
    await window.MathJax.typesetPromise([content]);
    jumpToChapter();
  } catch (error) {
    console.error("数式の表示に失敗しました。", error);
  }
});
