import { Descendant } from "slate";
import { render } from "@testing-library/vue";
import { h } from "vue";
import {
  withVue,
  Editable,
  Slate,
  createVueEditor,
  RenderElementProps,
} from "slate-vue3";
import { afterEach, describe, expect, test, vi } from "vitest";
import { DOMEditor } from "slate-vue3/dom";
import { nextTick } from "vue";

const initialValue: Descendant[] = [
  { type: "paragraph", children: [{ text: "hello" }] },
];

const renderEditor = (container: HTMLElement) => {
  const editor = withVue(createVueEditor());

  editor.children = initialValue;
  render(Slate, {
    props: {
      editor,
    },
    slots: {
      default: h(Editable),
    },
    container,
  });

  const textNode = container.querySelector("[data-slate-string]")!.firstChild!;
  return { editor, textNode };
};

describe("ReactEditor.findEventRange", () => {
  afterEach(() => {
    delete (document as any).caretPositionFromPoint;
    delete (document as any).caretRangeFromPoint;
  });

  test("uses caretRangeFromPoint outside shadow DOM", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);

    const { editor, textNode } = renderEditor(container);
    const caretPositionFromPoint = vi.fn();
    document.caretPositionFromPoint = caretPositionFromPoint;
    document.caretRangeFromPoint = vi.fn(() => {
      const range = document.createRange();
      range.setStart(textNode, 3);
      range.setEnd(textNode, 3);
      return range;
    });

    await nextTick();

    const range = DOMEditor.findEventRange(editor, {
      clientX: 10,
      clientY: 10,
      target: textNode.parentElement,
    });

    expect(caretPositionFromPoint).not.toHaveBeenCalled();
    expect(range).toEqual({
      anchor: { path: [0, 0], offset: 3 },
      focus: { path: [0, 0], offset: 3 },
    });
  });

  test("uses composedPath()[0] as target inside nested Shadow DOM", () => {
    const outerHost = document.createElement("div");
    document.body.appendChild(outerHost);
    const outerShadow = outerHost.attachShadow({ mode: "open" });
    const innerHost = document.createElement("div");
    outerShadow.appendChild(innerHost);
    const innerShadow = innerHost.attachShadow({ mode: "open" });
    const container = document.createElement("div");
    innerShadow.appendChild(container);

    const { editor, textNode } = renderEditor(container);
    document.caretPositionFromPoint = vi.fn(() => ({
      offsetNode: textNode,
      offset: 4,
      getClientRect: () => null,
    }));

    const range = DOMEditor.findEventRange(editor, {
      clientX: 12,
      clientY: 16,
      target: outerHost,
      composedPath: () => [textNode, textNode.parentElement, innerShadow],
    });

    expect(range).toEqual({
      anchor: { path: [0, 0], offset: 4 },
      focus: { path: [0, 0], offset: 4 },
    });
    outerHost.remove();
  });

  test("does not treat a non-ShadowRoot root as a shadow root", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);

    const { editor, textNode } = renderEditor(container);
    const otherDocument = document.implementation.createHTMLDocument("other");
    const findRootSpy = vi
      .spyOn(DOMEditor, "findDocumentOrShadowRoot")
      .mockReturnValue(otherDocument);
    const caretPositionFromPoint = vi.fn();
    document.caretPositionFromPoint = caretPositionFromPoint;
    document.caretRangeFromPoint = vi.fn(() => {
      const range = document.createRange();
      range.setStart(textNode, 1);
      range.setEnd(textNode, 1);
      return range;
    });

    try {
      const range = DOMEditor.findEventRange(editor, {
        clientX: 10,
        clientY: 10,
        target: textNode.parentElement,
      });

      expect(caretPositionFromPoint).not.toHaveBeenCalled();
      expect(range).toEqual({
        anchor: { path: [0, 0], offset: 1 },
        focus: { path: [0, 0], offset: 1 },
      });
    } finally {
      findRootSpy.mockRestore();
      container.remove();
    }
  });

  test("falls back to parentElement when composedPath()[0] is a Text node inside a void element", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const editor = withVue(createVueEditor());
    const { isVoid } = editor;
    editor.isVoid = (element) =>
      "type" in element && element.type === "image" ? true : isVoid(element);

    const voidValue: Descendant[] = [
      { type: "image", children: [{ text: "" }] },
      { type: "paragraph", children: [{ text: "after" }] },
    ];

    const renderElement = (props: RenderElementProps) =>
      "type" in props.element && props.element.type === "image"
        ? h(
            "div",
            { ...props.attributes, "data-testid": "child-shadow-host" },
            [
              h("span", { "data-testid": "void-label" }, "caption"),
              props.children,
            ],
          )
        : h("p", props.attributes, props.children);

    render(Slate, {
      props: {
        editor,
        initialValue: voidValue,
        renderElement,
      },
      slots: {
        default: () => h(Editable),
      },
      container,
    });

    const labelEl = container.querySelector('[data-testid="void-label"]')!;
    const labelText = labelEl.firstChild!;
    labelEl.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 100, height: 40 }) as DOMRect;

    const range = DOMEditor.findEventRange(editor, {
      clientX: 10,
      clientY: 35,
      target: container,
      composedPath: () => [labelText, labelEl],
    });

    expect(range).toEqual({
      anchor: { path: [1, 0], offset: 0 },
      focus: { path: [1, 0], offset: 0 },
    });
    container.remove();
  });

  test("resolves the host in the editor root when an event originates inside a child ShadowRoot", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const editor = withVue(createVueEditor());
    const { isVoid } = editor;
    editor.isVoid = (element) =>
      "type" in element && element.type === "image" ? true : isVoid(element);

    const voidValue: Descendant[] = [
      { type: "image", children: [{ text: "" }] },
      { type: "paragraph", children: [{ text: "after" }] },
    ];

    render(Slate, {
      props: {
        editor,
        initialValue: voidValue,
        renderElement: (props: RenderElementProps) => {
          return "type" in props.element && props.element.type === "image"
            ? h("div", props.attributes, [
                h("span", { "data-testid": "void-label" }, "caption"),
                props.children,
              ])
            : h("p", props.attributes, props.children);
        },
      },
      slots: {
        default: () => h(Editable),
      },
      container,
    });

    const childHost =
      container.querySelector('[data-testid="child-shadow-host"]') ??
      (container.querySelector("[data-slate-node='element']") as HTMLElement);
    const childShadow = childHost.attachShadow({ mode: "open" });
    const innerButton = document.createElement("button");
    childShadow.appendChild(innerButton);
    childHost.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 100, height: 40 }) as DOMRect;

    const range = DOMEditor.findEventRange(editor, {
      clientX: 10,
      clientY: 35,
      target: childHost,
      composedPath: () => [innerButton, childShadow, childHost, container],
    });

    expect(range).toEqual({
      anchor: { path: [1, 0], offset: 0 },
      focus: { path: [1, 0], offset: 0 },
    });
    container.remove();
  });

  test("returns null when suppressThrow is true on an unmounted editor", () => {
    const editor = withVue(createVueEditor());

    expect(
      DOMEditor.findEventRange(
        editor,
        { clientX: null, clientY: null },
        { suppressThrow: true },
      ),
    ).toBeNull();

    expect(
      DOMEditor.findEventRange(
        editor,
        { clientX: 10, clientY: 10, target: document.body },
        { suppressThrow: true },
      ),
    ).toBeNull();
  });

  test("throws when suppressThrow is false on an unmounted editor", () => {
    const editor = withVue(createVueEditor());

    expect(() =>
      DOMEditor.findEventRange(editor, {
        clientX: 10,
        clientY: 10,
        target: document.body,
      }),
    ).toThrow("Cannot resolve a DOM node from Slate node");
  });

  test("skips non-Node targets in composedPath when resolving the target", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);

    const { editor, textNode } = renderEditor(container);
    document.caretRangeFromPoint = vi.fn(() => {
      const range = document.createRange();
      range.setStart(textNode, 2);
      range.setEnd(textNode, 2);
      return range;
    });

    try {
      const range = DOMEditor.findEventRange(editor, {
        clientX: 10,
        clientY: 10,
        target: container,
        composedPath: () => [window, textNode, textNode.parentElement],
      });

      expect(range).toEqual({
        anchor: { path: [0, 0], offset: 2 },
        focus: { path: [0, 0], offset: 2 },
      });
    } finally {
      container.remove();
    }
  });

  test("falls back to event.target when composedPath has no node in the editor root", () => {
    const container = document.createElement("div");
    document.body.appendChild(container);

    const { editor, textNode } = renderEditor(container);
    const detachedNode = document.createElement("div");
    document.caretRangeFromPoint = vi.fn(() => {
      const range = document.createRange();
      range.setStart(textNode, 3);
      range.setEnd(textNode, 3);
      return range;
    });

    try {
      const range = DOMEditor.findEventRange(editor, {
        clientX: 10,
        clientY: 10,
        target: textNode.parentElement,
        composedPath: () => [detachedNode, window],
      });

      expect(range).toEqual({
        anchor: { path: [0, 0], offset: 3 },
        focus: { path: [0, 0], offset: 3 },
      });
    } finally {
      container.remove();
    }
  });
});
