import { jsx as t, jsxs as f } from "react/jsx-runtime";
import { useId as x, useState as w, useRef as $, useEffect as E } from "react";
import { createPortal as D } from "react-dom";
function p(...e) {
  return e.filter(Boolean).join(" ");
}
function M({ variant: e = "secondary", size: n = "medium", className: a, type: l = "button", ...c }) {
  return /* @__PURE__ */ t("button", { type: l, className: p("fn-button", `fn-button--${e}`, `fn-button--${n}`, a), ...c });
}
function L({ title: e, description: n, extra: a, children: l, className: c, ...i }) {
  return /* @__PURE__ */ f("div", { className: p("fn-card", c), ...i, children: [
    (e || n || a) && /* @__PURE__ */ f("div", { className: "fn-card__header", children: [
      /* @__PURE__ */ f("div", { children: [
        e && /* @__PURE__ */ t("h3", { children: e }),
        n && /* @__PURE__ */ t("p", { children: n })
      ] }),
      a
    ] }),
    l
  ] });
}
function R({ label: e, hint: n, error: a, id: l, className: c, ...i }) {
  const d = x(), u = l || d, s = a || n;
  return /* @__PURE__ */ f("div", { className: "fn-field", children: [
    e && /* @__PURE__ */ t("label", { htmlFor: u, children: e }),
    /* @__PURE__ */ t("input", { id: u, className: p("fn-input", !!a && "fn-input--error", c), "aria-invalid": a ? !0 : void 0, "aria-describedby": s ? `${u}-message` : void 0, ...i }),
    s && /* @__PURE__ */ t("span", { id: `${u}-message`, className: p("fn-field__hint", !!a && "fn-field__hint--error"), children: s })
  ] });
}
function j({ tone: e = "neutral", dot: n = !1, className: a, children: l, ...c }) {
  return /* @__PURE__ */ f("span", { className: p("fn-badge", `fn-badge--${e}`, a), ...c, children: [
    n && /* @__PURE__ */ t("span", { className: "fn-badge__dot", "aria-hidden": "true" }),
    l
  ] });
}
function B({ label: e, className: n, ...a }) {
  return /* @__PURE__ */ f("label", { className: p("fn-switch", n), children: [
    /* @__PURE__ */ t("input", { type: "checkbox", role: "switch", ...a }),
    /* @__PURE__ */ t("span", { className: "fn-switch__track", "aria-hidden": "true", children: /* @__PURE__ */ t("span", {}) }),
    e && /* @__PURE__ */ t("span", { children: e })
  ] });
}
function K({ value: e, max: n = 100, showValue: a = !1, className: l, ...c }) {
  const i = Number.isFinite(n) && n > 0 ? n : 100, d = Number.isFinite(e) ? Math.max(0, Math.min(e, i)) : 0, u = Math.round(d / i * 100);
  return /* @__PURE__ */ f("div", { className: p("fn-progress", l), ...c, children: [
    /* @__PURE__ */ t("div", { className: "fn-progress__track", role: "progressbar", "aria-valuemin": 0, "aria-valuemax": i, "aria-valuenow": d, children: /* @__PURE__ */ t("span", { style: { width: `${u}%` } }) }),
    a && /* @__PURE__ */ f("span", { className: "fn-progress__value", children: [
      u,
      "%"
    ] })
  ] });
}
function H({ src: e, alt: n = "", size: a = "medium", children: l, className: c, ...i }) {
  return /* @__PURE__ */ t("span", { className: p("fn-avatar", `fn-avatar--${a}`, c), ...i, children: e ? /* @__PURE__ */ t("img", { src: e, alt: n }) : l });
}
function P({ items: e, defaultValue: n, value: a, onChange: l, className: c }) {
  var k;
  const i = x(), [d, u] = w(n ?? ((k = e.find((r) => !r.disabled)) == null ? void 0 : k.key) ?? ""), s = a ?? d, g = (r) => {
    a === void 0 && u(r), l == null || l(r);
  }, h = e.filter((r) => !r.disabled);
  return /* @__PURE__ */ f("div", { className: p("fn-tabs", c), children: [
    /* @__PURE__ */ t("div", { className: "fn-tabs__list", role: "tablist", onKeyDown: (r) => {
      var o;
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(r.key) || !h.length) return;
      r.preventDefault();
      const b = h.findIndex((m) => m.key === s), N = r.key === "Home" ? 0 : r.key === "End" ? h.length - 1 : (b + (r.key === "ArrowRight" ? 1 : -1) + h.length) % h.length;
      g(h[N].key), (o = r.currentTarget.querySelectorAll('[role="tab"]:not(:disabled)')[N]) == null || o.focus();
    }, children: e.map((r, b) => /* @__PURE__ */ t("button", { id: `${i}-tab-${b}`, type: "button", role: "tab", "aria-selected": s === r.key, "aria-controls": `${i}-panel-${b}`, tabIndex: s === r.key ? 0 : -1, disabled: r.disabled, onClick: () => g(r.key), children: r.label }, r.key)) }),
    e.map((r, b) => /* @__PURE__ */ t("div", { role: "tabpanel", id: `${i}-panel-${b}`, "aria-labelledby": `${i}-tab-${b}`, hidden: s !== r.key, children: r.content }, r.key))
  ] });
}
function v(...e) {
  return e.filter(Boolean).join(" ");
}
function q({ label: e, id: n, className: a, ...l }) {
  const c = x(), i = n ?? c;
  return /* @__PURE__ */ f("span", { className: "fn-checkbox-field", children: [
    /* @__PURE__ */ t("input", { ...l, id: i, type: "checkbox", className: v("fn-checkbox", a) }),
    e != null && /* @__PURE__ */ t("label", { htmlFor: i, children: e })
  ] });
}
function O({ label: e, id: n, className: a, children: l, ...c }) {
  const i = x(), d = n ?? i;
  return /* @__PURE__ */ f("span", { className: "fn-select-field", children: [
    e != null && /* @__PURE__ */ t("label", { htmlFor: d, children: e }),
    /* @__PURE__ */ t("select", { ...c, id: d, className: v("fn-select", a), children: l })
  ] });
}
const y = [], S = 'a[href], area[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), iframe, [contenteditable="true"], [tabindex]:not([tabindex="-1"])';
function I(e) {
  return Array.from(e.querySelectorAll(S)).filter((n) => n.tabIndex >= 0 && !n.closest("[inert], [hidden]") && n.getClientRects().length > 0);
}
function V({ open: e, onClose: n, title: a, children: l, className: c }) {
  const i = x(), d = $(null), u = $(n);
  return u.current = n, E(() => {
    if (!e) return;
    const s = d.current;
    if (!s) return;
    const g = document.activeElement instanceof HTMLElement ? document.activeElement : null, h = Symbol("dialog");
    y.push(h);
    const k = () => y[y.length - 1] === h, r = () => (I(s)[0] ?? s).focus();
    r();
    const b = (o) => {
      if (!k()) return;
      if (o.key === "Escape") {
        o.preventDefault(), o.stopPropagation(), u.current();
        return;
      }
      if (o.key !== "Tab") return;
      const m = I(s);
      if (!m.length) {
        o.preventDefault(), s.focus();
        return;
      }
      const _ = m.indexOf(document.activeElement);
      o.shiftKey && _ <= 0 ? (o.preventDefault(), m[m.length - 1].focus()) : !o.shiftKey && (_ === -1 || _ === m.length - 1) && (o.preventDefault(), m[0].focus());
    }, N = (o) => {
      k() && !s.contains(o.target) && r();
    };
    return document.addEventListener("keydown", b, !0), document.addEventListener("focusin", N, !0), () => {
      document.removeEventListener("keydown", b, !0), document.removeEventListener("focusin", N, !0);
      const o = y.indexOf(h), m = k();
      o !== -1 && y.splice(o, 1), m && (g != null && g.isConnected) && g.focus();
    };
  }, [e]), !e || typeof document > "u" ? null : D(/* @__PURE__ */ t("div", { className: "fn-dialog-overlay", onMouseDown: (s) => {
    s.target === s.currentTarget && y[y.length - 1] && d.current && u.current();
  }, children: /* @__PURE__ */ f("div", { ref: d, className: v("fn-dialog", c), role: "dialog", "aria-modal": "true", "aria-labelledby": i, tabIndex: -1, children: [
    /* @__PURE__ */ t("h2", { id: i, className: "fn-dialog__title", children: a }),
    l
  ] }) }), document.body);
}
function z({ columns: e, rows: n, getRowKey: a, emptyContent: l = "暂无数据", className: c, ...i }) {
  return /* @__PURE__ */ f("table", { ...i, className: v("fn-table", c), children: [
    /* @__PURE__ */ t("thead", { children: /* @__PURE__ */ t("tr", { children: e.map((d) => /* @__PURE__ */ t("th", { scope: "col", children: d.header }, d.key)) }) }),
    /* @__PURE__ */ t("tbody", { children: n.length ? n.map((d, u) => /* @__PURE__ */ t("tr", { children: e.map((s) => /* @__PURE__ */ t("td", { children: s.render(d, u) }, s.key)) }, a(d, u))) : /* @__PURE__ */ t("tr", { children: /* @__PURE__ */ t("td", { className: "fn-table__empty", colSpan: Math.max(e.length, 1), children: l }) }) })
  ] });
}
export {
  H as Avatar,
  j as Badge,
  M as Button,
  L as Card,
  q as Checkbox,
  V as Dialog,
  R as Input,
  K as Progress,
  O as Select,
  B as Switch,
  z as Table,
  P as Tabs
};
