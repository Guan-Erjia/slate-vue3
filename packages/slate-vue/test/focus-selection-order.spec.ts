import { Descendant, Transforms } from "slate";
import { render } from "@testing-library/vue";
import { h, nextTick } from "vue";
import { afterAll, beforeAll, describe, expect, test, vi } from "vitest";
import { DOMEditor, IS_FOCUSED } from "slate-vue3/dom";
import { withVue } from "../plugin/with-vue";
import { Slate } from "../components/slate";
import { Editable } from "../components/editable";
import { createVueEditor } from "../utils/createVueEditor";

const initialValue: Descendant[] = [
  { type: "paragraph", children: [{ text: "hello world" }] },
];

describe("ReactEditor.focus", () => {
  const originalExecCommand = Object.getOwnPropertyDescriptor(
    document,
    "execCommand",
  );

  beforeAll(() => {
    Object.defineProperty(document, "execCommand", {
      configurable: true,
      writable: true,
      value: vi.fn(() => true),
    });
  });

  afterAll(() => {
    if (originalExecCommand) {
      Object.defineProperty(document, "execCommand", originalExecCommand);
    } else {
      delete (document as unknown as Record<string, unknown>).execCommand;
    }
  });

  test("restores the DOM selection with setBaseAndExtent after focusing the editable", async () => {
    const editor = withVue(createVueEditor());

    render(Slate, {
      props: {
        editor,
        initialValue,
      },
      slots: {
        default: () => h(Editable),
      },
    });

    Transforms.select(editor, {
      anchor: { path: [0, 0], offset: 6 },
      focus: { path: [0, 0], offset: 6 },
    });

    await nextTick();

    const el = DOMEditor.toDOMNode(editor, editor);
    const calls: string[] = [];
    const focus = vi
      .spyOn(el, "focus")
      .mockImplementation(() => calls.push("focus"));
    const setBaseAndExtent = vi
      .spyOn(Selection.prototype, "setBaseAndExtent")
      .mockImplementation(() => calls.push("setBaseAndExtent"));

    DOMEditor.focus(editor);

    expect(calls).toEqual(["focus", "setBaseAndExtent"]);
    focus.mockRestore();
    setBaseAndExtent.mockRestore();
  });

  test("restores the selection through the ShadowRoot inside Shadow DOM", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const shadowRoot = host.attachShadow({ mode: "open" });
    const container = document.createElement("div");
    shadowRoot.appendChild(container);
    const editor = withVue(createVueEditor());

    render(Slate, {
      props: {
        editor,
        initialValue,
      },
      slots: {
        default: () => h(Editable),
      },
      container,
    });

    Transforms.select(editor, {
      anchor: { path: [0, 0], offset: 6 },
      focus: { path: [0, 0], offset: 6 },
    });
    await nextTick();

    const textNode = container.querySelector(
      "[data-slate-string]",
    )!.firstChild!;
    const shadowSelection = {
      removeAllRanges: vi.fn(),
      addRange: vi.fn(),
    };
    Object.defineProperty(shadowRoot, "getSelection", {
      value: () => shadowSelection,
      configurable: true,
    });
    IS_FOCUSED.set(editor, false);

    DOMEditor.focus(editor);

    expect(IS_FOCUSED.get(editor)).toBe(true);
    expect(shadowSelection.removeAllRanges).toHaveBeenCalledTimes(1);
    expect(shadowSelection.addRange).toHaveBeenCalledTimes(1);
    const domRange = shadowSelection.addRange.mock.calls[0][0];
    expect(domRange.startContainer).toBe(textNode);
    expect(domRange.startOffset).toBe(6);
    expect(domRange.collapsed).toBe(true);
    host.remove();
  });

  test("restores the selection with setBaseAndExtent when ShadowRoot.getSelection is unavailable", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const shadowRoot = host.attachShadow({ mode: "open" });
    const container = document.createElement("div");
    shadowRoot.appendChild(container);
    const editor = withVue(createVueEditor());

    render(Slate, {
      props: {
        editor,
        initialValue,
      },
      slots: {
        default: () => h(Editable),
      },
      container,
    });

    Transforms.select(editor, {
      anchor: { path: [0, 0], offset: 9 },
      focus: { path: [0, 0], offset: 3 },
    });
    await nextTick();

    const textNode = container.querySelector(
      "[data-slate-string]",
    )!.firstChild!;
    const docSelection = {
      removeAllRanges: vi.fn(),
      addRange: vi.fn(),
      setBaseAndExtent: vi.fn(),
    };
    const getSelectionSpy = vi
      .spyOn(document, "getSelection")
      .mockReturnValue(docSelection as unknown as Selection);
    IS_FOCUSED.set(editor, false);

    DOMEditor.focus(editor);

    expect(IS_FOCUSED.get(editor)).toBe(true);
    expect(docSelection.setBaseAndExtent).toHaveBeenCalledTimes(1);
    expect(docSelection.setBaseAndExtent).toHaveBeenCalledWith(
      textNode,
      9,
      textNode,
      3,
    );
    expect(docSelection.removeAllRanges).not.toHaveBeenCalled();
    expect(docSelection.addRange).not.toHaveBeenCalled();
    getSelectionSpy.mockRestore();
    host.remove();
  });

  test("restores a forward expanded selection with setBaseAndExtent from ShadowRoot.getSelection", async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const shadowRoot = host.attachShadow({ mode: "open" });
    const container = document.createElement("div");
    shadowRoot.appendChild(container);
    const editor = withVue(createVueEditor());

    render(Slate, {
      props: {
        editor,
        initialValue,
      },
      slots: {
        default: () => h(Editable),
      },
      container,
    });
    Transforms.select(editor, {
      anchor: { path: [0, 0], offset: 2 },
      focus: { path: [0, 0], offset: 8 },
    });
    await nextTick();

    const textNode = container.querySelector(
      "[data-slate-string]",
    )!.firstChild!;
    const shadowSelection = {
      removeAllRanges: vi.fn(),
      addRange: vi.fn(),
      setBaseAndExtent: vi.fn(),
    };
    Object.defineProperty(shadowRoot, "getSelection", {
      value: () => shadowSelection,
      configurable: true,
    });
    IS_FOCUSED.set(editor, false);
    DOMEditor.focus(editor);

    expect(IS_FOCUSED.get(editor)).toBe(true);
    expect(shadowSelection.setBaseAndExtent).toHaveBeenCalledTimes(1);
    expect(shadowSelection.setBaseAndExtent).toHaveBeenCalledWith(
      textNode,
      2,
      textNode,
      8,
    );
    expect(shadowSelection.removeAllRanges).not.toHaveBeenCalled();
    expect(shadowSelection.addRange).not.toHaveBeenCalled();
    host.remove();
  });
});
