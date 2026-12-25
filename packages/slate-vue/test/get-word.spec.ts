import { render, cleanup } from "@testing-library/vue";
import { h } from "vue";
import { createVueEditor, withVue } from "slate-vue3";
import { DOMEditor, IS_COMPOSING } from "slate-vue3/dom";
import { Editor } from "slate";
import { Editable, Slate } from "slate-vue3";
import { describe, afterEach, test, expect, vi } from "vitest";

const setup = (text: string) => {
  const editor = withVue(createVueEditor());

  editor.children = [{ type: "paragraph", children: [{ text }] }];

  render(Slate, {
    props: {
      editor,
    },
    slots: {
      default: () => h(Editable),
    },
  });

  return editor;
};

const domText = (editor: ReturnType<typeof withVue>) => {
  const [text] = Editor.nodes(editor, { at: [0, 0] });
  const element = DOMEditor.toDOMNode(editor, text[0]);

  return element.querySelector("[data-slate-string]")!
    .firstChild as globalThis.Text;
};

describe("DOMEditor.getWord", () => {
  afterEach(() => {
    cleanup();
  });

  test("matches Editor.word when nothing is being composed", async () => {
    const editor = setup("hello world");

    editor.selection = {
      anchor: { path: [0, 0], offset: 8 },
      focus: { path: [0, 0], offset: 8 },
    };

    expect(DOMEditor.getWord(editor)).toEqual({
      range: Editor.word(editor),
      text: "world",
    });
  });

  test("includes text that is still being composed", async () => {
    const editor = setup("hello wor");
    const node = domText(editor);

    IS_COMPOSING.set(editor, true);
    try {
      node.textContent = "hello world";
      document.getSelection()!.collapse(node, 11);

      expect(DOMEditor.getWord(editor)?.text).toBe("world");

      expect(
        Editor.string(
          editor,
          Editor.word(editor, {
            at: { path: [0, 0], offset: 9 },
          })!,
        ),
      ).toBe("wor");
    } finally {
      IS_COMPOSING.set(editor, false);
    }
  });

  test("resolves composed text from a nested ShadowRoot", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const outerShadow = host.attachShadow({ mode: "open" });
    const innerHost = document.createElement("div");
    outerShadow.appendChild(innerHost);
    const innerShadow = innerHost.attachShadow({ mode: "open" });
    const container = document.createElement("div");
    innerShadow.appendChild(container);
    const prototype = Selection.prototype;
    const originalGetComposedRanges = Object.getOwnPropertyDescriptor(
      prototype,
      "getComposedRanges",
    );
    const originalDirection = Object.getOwnPropertyDescriptor(
      prototype,
      "direction",
    );

    const editor = withVue(createVueEditor());

    render(Slate, {
      props: {
        editor,
        initialValue: [{ children: [{ text: "hello " }] }],
      },
      slots: {
        default: () => h(Editable),
      },
      container,
    });

    const node = domText(editor);
    node.textContent = "hello nihao";

    const staticRange = new StaticRange({
      startContainer: node,
      startOffset: 11,
      endContainer: node,
      endOffset: 11,
    });
    const getComposedRanges = vi.fn(() => [staticRange]);
    Object.defineProperty(prototype, "getComposedRanges", {
      value: getComposedRanges,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(prototype, "direction", {
      get: () => "forward",
      configurable: true,
    });

    try {
      IS_COMPOSING.set(editor, true);

      expect(DOMEditor.getWord(editor)).toEqual({
        range: {
          anchor: { path: [0, 0], offset: 6 },
          focus: { path: [0, 0], offset: 11 },
        },
        text: "nihao",
      });
      expect(getComposedRanges).toHaveBeenCalledWith({
        shadowRoots: [innerShadow, outerShadow],
      });
    } finally {
      IS_COMPOSING.set(editor, false);
      for (const [key, descriptor] of [
        ["getComposedRanges", originalGetComposedRanges],
        ["direction", originalDirection],
      ] as const) {
        if (descriptor) {
          Object.defineProperty(
            prototype,
            key as "getComposedRanges" | "direction",
            descriptor,
          );
        } else {
          delete prototype[key];
        }
      }
      host.remove();
    }
  });

  test("uses the start endpoint for a backward composed range in a nested ShadowRoot", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const outerShadow = host.attachShadow({ mode: "open" });
    const innerHost = document.createElement("div");
    outerShadow.appendChild(innerHost);
    const innerShadow = innerHost.attachShadow({ mode: "open" });
    const container = document.createElement("div");
    innerShadow.appendChild(container);
    const prototype = Selection.prototype;
    const originalGetComposedRanges = Object.getOwnPropertyDescriptor(
      prototype,
      "getComposedRanges",
    );
    const originalDirection = Object.getOwnPropertyDescriptor(
      prototype,
      "direction",
    );

    const editor = withVue(createVueEditor());
    render(Slate, {
      props: {
        editor,
        initialValue: [{ children: [{ text: "hello " }] }],
      },
      slots: {
        default: () => h(Editable),
      },
      container,
    });
    const node = domText(editor);
    node.textContent = "hello nihao";

    const staticRange = new StaticRange({
      startContainer: node,
      startOffset: 2,
      endContainer: node,
      endOffset: 9,
    });
    Object.defineProperty(prototype, "getComposedRanges", {
      value: vi.fn(() => [staticRange]),
      configurable: true,
      writable: true,
    });
    Object.defineProperty(prototype, "direction", {
      get: () => "backward",
      configurable: true,
    });

    try {
      IS_COMPOSING.set(editor, true);

      expect(DOMEditor.getWord(editor)).toEqual({
        range: {
          anchor: { path: [0, 0], offset: 0 },
          focus: { path: [0, 0], offset: 5 },
        },
        text: "hello",
      });
    } finally {
      IS_COMPOSING.set(editor, false);
      for (const [key, descriptor] of [
        ["getComposedRanges", originalGetComposedRanges],
        ["direction", originalDirection],
      ] as const) {
        if (descriptor) {
          Object.defineProperty(
            prototype,
            key as "getComposedRanges" | "direction",
            descriptor,
          );
        } else {
          delete (prototype as unknown as Record<string, unknown>)[key];
        }
      }
      host.remove();
    }
  });

  test("falls back to editor state when getComposedRanges returns no ranges while composing", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const shadowRoot = host.attachShadow({ mode: "open" });
    const container = document.createElement("div");
    shadowRoot.appendChild(container);
    const prototype = Selection.prototype;
    const originalGetComposedRanges = Object.getOwnPropertyDescriptor(
      prototype,
      "getComposedRanges",
    );

    const editor = withVue(createVueEditor());
    render(Slate, {
      props: {
        editor,
        initialValue: [{ children: [{ text: "hello" }] }],
      },
      slots: {
        default: () => h(Editable),
      },
      container,
    });
    editor.selection = {
      anchor: { path: [0, 0], offset: 2 },
      focus: { path: [0, 0], offset: 2 },
    };
    const node = domText(editor);
    node.textContent = "hello world";

    Object.defineProperty(prototype, "getComposedRanges", {
      value: vi.fn(() => []),
      configurable: true,
      writable: true,
    });

    try {
      IS_COMPOSING.set(editor, true);

      expect(DOMEditor.getWord(editor)).toEqual({
        range: {
          anchor: { path: [0, 0], offset: 0 },
          focus: { path: [0, 0], offset: 5 },
        },
        text: "hello",
      });
    } finally {
      IS_COMPOSING.set(editor, false);
      if (originalGetComposedRanges) {
        Object.defineProperty(
          prototype,
          "getComposedRanges",
          originalGetComposedRanges,
        );
      } else {
        delete (prototype as unknown as Record<string, unknown>)
          .getComposedRanges;
      }
      host.remove();
    }
  });
});
