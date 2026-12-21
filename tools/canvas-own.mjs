// Gives a Gemini Canvas copy a way to hand over its own code:  withOwnCode(html, name), or
//   node tools/canvas-own.mjs <file.html> "<name>"     (rewrites the file)
//
// Why. Gemini refuses the no-key request on a shared Canvas for some Google accounts (the maker's own, on
// 20 and 21 December 2026), while the same code pasted into a Canvas of the reader's own is answered. Gemini's
// page has no "Copy Canvas" button to press, so the page itself offers its code, with the steps: a new Gemini
// chat, Canvas, a hello page; Code, select all, paste; Preview. (The code is too long to go through the chat box,
// where Gemini has to write it all out again. Pasted into a Canvas's Code view, any length goes in unchanged.)
//
// How. A page in Canvas cannot fetch itself (it is a blob: document) and the clipboard API is closed to it, but
// document.execCommand("copy") inside a click works. So the page carries a small packed outline of itself: the
// whole file with the text of each long <script> and <style> left out. Those texts are read back from the page,
// where they stay exactly as they arrived, and checked by length and hash. Outline plus texts is the file,
// character for character, so a copy offers the same code again. The outline adds a few KB.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const LONG = 200;                                    // shorter scripts and styles stay in the outline as they are
const ELEMENTS = /(<(script|style)\b[^>]*>)([\s\S]*?)(<\/\2\s*>)/gi;
const HOLE = "\u0000";                               // stands for the outline itself while the outline is made
const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h; };

// What runs in the page. It is written into the copy as text (ownCode.toString()), so it stands alone:
// nothing from this file is in scope there.
function ownCode(NAME) {
  var keeper = document.getElementById("canvasOwnCode"), code = "", why = "";
  try {
    var hash = function (s) { var h = 0x811c9dc5; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h; };
    var bytes = Uint8Array.from(atob(keeper.textContent), function (c) { return c.charCodeAt(0); });
    var outline = JSON.parse(new TextDecoder().decode(bytes));
    var found = Array.prototype.slice.call(document.querySelectorAll("script,style")), out = [];
    outline.forEach(function (part) {
      if (typeof part === "string") return out.push(part);
      if (part === 0) return out.push(keeper.textContent);
      for (var i = 0; i < found.length; i++) {
        var el = found[i], text = el && el.textContent;
        if (el && el.localName === part[0] && text.length === part[1] && hash(text) === part[2]) { found[i] = null; return out.push(text); }
      }
      throw new Error("a " + part[0] + " of " + part[1] + " characters is not in the page as it arrived");
    });
    code = out.join("");
  } catch (e) { why = String(e && e.message || e); console.warn("This page could not gather its own code: " + why); }

  var size = code.length >= 1e6 ? (code.length / 1e6).toFixed(1) + " MB" : Math.round(code.length / 1000) + " KB";
  // Shows the card in the page, or in the tab the page opened (doc). A modal dialog makes everything outside it
  // dead to clicks, so the card goes inside one that is open.
  function offer(doc) {
    doc = doc || document;
    var old = doc.getElementById("canvasOwn"); if (old) old.remove();
    var make = function (tag, style, text) { var e = doc.createElement(tag); if (style) e.style.cssText = style; if (text) e.textContent = text; return e; };
    var host = null; try { host = doc.querySelector("dialog:modal"); } catch (e) {}
    var card = make("div", "position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483000;box-sizing:border-box;width:min(560px,94vw);max-height:90vh;overflow:auto;" +
      "padding:14px 16px;border-radius:12px;border:1px solid #c9ced6;background:#fff;color:#1f2328;box-shadow:0 10px 32px rgba(0,0,0,.35);font:15px/1.45 system-ui,-apple-system,'Segoe UI',sans-serif;text-align:left");
    card.id = "canvasOwn"; card.setAttribute("role", "dialog"); card.setAttribute("aria-label", "A Canvas of your own");
    var close = make("button", "float:right;margin:-4px -6px 0 8px;border:0;background:none;color:#57606a;font:20px/1 system-ui,sans-serif;cursor:pointer;padding:4px 8px", "\u00d7");
    close.id = "canvasOwnClose"; close.type = "button"; close.title = "Close"; close.setAttribute("aria-label", "Close"); close.onclick = function () { card.remove(); };
    var list = make("ol", "margin:0;padding-left:22px"), one = make("li", "margin:0 0 6px"), said = make("span", "margin-left:10px;color:#1a7f37");
    var copy = make("button", "border:0;border-radius:8px;padding:7px 14px;background:#1a73e8;color:#fff;font:600 15px/1.2 system-ui,-apple-system,'Segoe UI',sans-serif;cursor:pointer", "Copy the code");
    copy.id = "canvasOwnCopy"; copy.type = "button"; said.id = "canvasOwnSaid";
    copy.onclick = function () {
      var ok = false;
      if (code) {
        // Chrome allows a copy only within five seconds of the press. Selecting this much text in a hidden box can
        // take longer (1.7 MB took six seconds), so the text is handed over in the copy event itself, which takes
        // milliseconds. The hidden box is kept for a browser where that does nothing.
        var put = function (ev) { ev.clipboardData.setData("text/plain", code); ev.preventDefault(); ok = true; };
        doc.addEventListener("copy", put);
        try { ok = doc.execCommand("copy") && ok; } catch (e) { ok = false; }
        doc.removeEventListener("copy", put);
        if (!ok) {
          var box = make("textarea", "position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;white-space:pre;overflow:hidden"); box.readOnly = true; box.value = code;
          card.appendChild(box); box.focus(); box.select();
          try { ok = doc.execCommand("copy"); } catch (e) {}
          box.remove(); copy.focus();
        }
      }
      said.style.color = ok ? "#1a7f37" : "#b3261e";
      said.textContent = ok ? "Copied: " + size + " of code. Now steps 2 to 4." : code ? "The copy did not get through here. Try Chrome on a computer." : "This page could not gather its code.";
    };
    one.appendChild(copy); one.appendChild(said); list.appendChild(one);
    [["Start a new Gemini chat, choose ", "Canvas", ", and ask for \u201ca hello page\u201d."],
     ["In the Canvas it makes, press ", "Code", ", select all of it, and paste."],
     ["Press ", "Preview", ": " + NAME + ", with Gemini answering."]].forEach(function (t) {
      var li = make("li", "margin:0 0 4px"); li.appendChild(doc.createTextNode(t[0])); li.appendChild(make("b", "", t[1])); li.appendChild(doc.createTextNode(t[2])); list.appendChild(li);
    });
    card.appendChild(close);
    card.appendChild(make("b", "display:block;margin:0 0 4px;font-size:16px", "A Canvas of your own"));
    card.appendChild(make("p", "margin:0 0 8px", "For some Google accounts, Gemini does not answer on a shared page like this one. It does answer in a Canvas you made yourself, signed in to Google, in Chrome. To make yours:"));
    card.appendChild(list);
    (host || doc.body).appendChild(card);
    return card;
  }
  window.canvasOwn = { name: NAME, code: code, why: why, offer: offer };
}

// The page with the outline and the code above added before </body>.
export function withOwnCode(html, name) {
  if (html.includes("canvasOwnCode")) throw new Error("the page already holds its own code");
  if (html.includes(HOLE)) throw new Error("the page has a NUL character in it");
  if (/\r/.test(html)) throw new Error("the page has CR line ends: read it with LF only, since a browser reads CRLF as LF and the hashes would not match");
  const at = html.lastIndexOf("</body>");
  if (at < 0) throw new Error("the page has no </body>");
  const page = html.slice(0, at) +
    '<script type="text/plain" id="canvasOwnCode">' + HOLE + "</script>\n" +
    "<script>\n// A Canvas of your own: the page can hand over this whole file, for pasting into a Gemini Canvas's Code view.\n" +
    "// The element above is a packed outline of the file; the long scripts and styles are read back from the page.\n" +
    "(" + ownCode.toString().replace(/\r\n/g, "\n") + ")(" + JSON.stringify(name) + ");\n</script>\n" + html.slice(at);   // this file may be checked out with CRLF
  const outline = []; let from = 0, holes = 0;
  for (const m of page.matchAll(ELEMENTS)) {
    const text = m[3], start = m.index + m[1].length;
    if (text === HOLE) { outline.push(page.slice(from, start), 0); holes++; }
    else if (text.length >= LONG) outline.push(page.slice(from, start), [m[2].toLowerCase(), text.length, fnv(text)]);
    else continue;
    from = start + text.length;
  }
  outline.push(page.slice(from));
  if (holes !== 1) throw new Error("expected the outline's own place once, found it " + holes + " times");
  const out = page.replace(HOLE, () => Buffer.from(JSON.stringify(outline), "utf8").toString("base64"));
  if (rebuilt(out) !== out) throw new Error("the page does not rebuild from its outline");
  return out;
}

// What the page will do, done here on the text: a check that outline plus texts is the file.
export function rebuilt(html) {
  const found = [...html.matchAll(ELEMENTS)].map(m => ({ tag: m[2].toLowerCase(), text: m[3], id: /\bid="canvasOwnCode"/.test(m[1]) }));
  const keeper = found.find(e => e.id);
  if (!keeper) return null;
  return JSON.parse(Buffer.from(keeper.text, "base64").toString("utf8")).map(part => {
    if (typeof part === "string") return part;
    if (part === 0) return keeper.text;
    const i = found.findIndex(e => e && e.tag === part[0] && e.text.length === part[1] && fnv(e.text) === part[2]);
    if (i < 0) throw new Error("a " + part[0] + " of " + part[1] + " characters is missing");
    const text = found[i].text; found[i] = null; return text;
  }).join("");
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [file, name] = process.argv.slice(2);
  if (!file || !name) { console.error('usage: node tools/canvas-own.mjs <file.html> "<name>"'); process.exit(2); }
  const out = withOwnCode(fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n"), name);
  fs.writeFileSync(file, out);
  console.log(path.basename(file) + " can now hand over its own code: " + Math.round(Buffer.byteLength(out) / 1000) + " KB");
}
