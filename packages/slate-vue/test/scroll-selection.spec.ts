import { Transforms } from "slate";
import { expect, test, vi } from "vitest";
import { fireEvent, render } from "@testing-library/vue";
import { h, nextTick } from "vue";
import { withVue, Editable, Slate, createVueEditor } from "slate-vue3";
import { DOMEditor } from "slate-vue3/dom";
import { sleep } from "../../../integration/support/utils";

Object.defineProperty(HTMLElement.prototype, "isContentEditable", {
  configurable: true,
  get() {
    return (
      this.closest("[contenteditable]")?.getAttribute("contenteditable") ===
      "true"
    );
  },
});

const setup = async () => {
  const editor = withVue(createVueEditor());
  const scrollSelectionIntoView = vi.fn();

  const initialValue = [
    { type: "paragraph", children: [{ text: "" }] },
    { type: "paragraph", children: [{ text: "" }] },
  ];

  editor.children = initialValue;

  render(Slate, {
    props: {
      editor,
    },
    slots: {
      default: h(Editable, {
        scrollSelectionIntoView,
      }),
    },
  });

  await nextTick();

  DOMEditor.focus(editor);
  Transforms.select(editor, { path: [1, 0], offset: 0 });

  await sleep();

  scrollSelectionIntoView.mockClear();
  return { editor, scrollSelectionIntoView };
};

test("does not scroll for an edit that did not come from user input", async () => {
  const { editor, scrollSelectionIntoView } = await setup();

  editor.deleteBackward("character");
  await nextTick();

  expect(editor.children).toHaveLength(1);
  expect(scrollSelectionIntoView).not.toHaveBeenCalled();
});

test("does not scroll an already synchronized selection on a render without input", async () => {
  const { editor, scrollSelectionIntoView } = await setup();

  editor.onChange();
  await nextTick();

  expect(scrollSelectionIntoView).not.toHaveBeenCalled();
});

test("does not scroll when an edit elsewhere leaves the selection unchanged", async () => {
  const { editor, scrollSelectionIntoView } = await setup();

  Transforms.insertText(editor, "Elsewhere", {
    at: { path: [0, 0], offset: 0 },
  });
  await nextTick();

  expect(scrollSelectionIntoView).not.toHaveBeenCalled();
});

test("does not scroll an unfocused editor after its selection moves with an edit", async () => {
  const { editor, scrollSelectionIntoView } = await setup();

  DOMEditor.blur(editor);
  await nextTick();
  scrollSelectionIntoView.mockClear();

  editor.deleteBackward("character");
  await nextTick();

  expect(scrollSelectionIntoView).not.toHaveBeenCalled();
});

test("scrolls when navigation input moves to an already synchronized DOM selection with a range", async () => {
  const editor = withVue(createVueEditor());
  const scrollSelectionIntoView = vi.fn();
  render(Slate, {
    props: {
      editor,
      initialValue: [{ children: [{ text: "hello" }] }],
    },
    slots: {
      default: () => h(Editable, { scrollSelectionIntoView }),
    },
  });
  DOMEditor.focus(editor);
  Transforms.select(editor, { path: [0, 0], offset: 2 });
  await nextTick();
  scrollSelectionIntoView.mockClear();

  const editable = DOMEditor.toDOMNode(editor, editor);
  const textNode = editable.querySelector("[data-slate-string]")!.firstChild!;
  document.getSelection()!.collapse(textNode, 3);

  fireEvent.keyDown(editable, { key: "ArrowDown" });
  Transforms.select(editor, { path: [0, 0], offset: 3 });
  await nextTick();

  expect(scrollSelectionIntoView).toHaveBeenCalledTimes(1);
  const [calledEditor, domRange] = scrollSelectionIntoView.mock.calls[0];
  expect(calledEditor).toBe(editor);
  expect(domRange).toBeInstanceOf(Range);
  expect(domRange.startContainer).toBe(textNode);
  expect(domRange.startOffset).toBe(3);
});

test("does not throw or scroll when navigation input matches a composed selection with rangeCount 0", async () => {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const shadowRoot = host.attachShadow({ mode: "open" });
  const container = document.createElement("div");
  shadowRoot.appendChild(container);

  const editor = withVue(createVueEditor());
  const scrollSelectionIntoView = vi.fn();
  render(Slate, {
    props: {
      editor,
      initialValue: [{ children: [{ text: "hello" }] }],
    },
    slots: {
      default: () => h(Editable, { scrollSelectionIntoView }),
    },
    container,
  });
  DOMEditor.focus(editor);
  Transforms.select(editor, { path: [0, 0], offset: 2 });
  scrollSelectionIntoView.mockClear();

  const editable = DOMEditor.toDOMNode(editor, editor);
  const textNode = container.querySelector("[data-slate-string]")!.firstChild!;
  const getRangeAt = vi.fn(() => {
    throw new DOMException("IndexSizeError", "IndexSizeError");
  });
  const composedSelection = Object.create(Selection.prototype) as Selection;
  Object.defineProperties(composedSelection, {
    type: { value: "Caret", configurable: true },
    rangeCount: { value: 0, configurable: true },
    direction: { value: "forward", configurable: true },
    anchorNode: { value: host, configurable: true },
    anchorOffset: { value: 0, configurable: true },
    focusNode: { value: host, configurable: true },
    focusOffset: { value: 0, configurable: true },
    isCollapsed: { value: true, configurable: true },
    getRangeAt: { value: getRangeAt, configurable: true },
    getComposedRanges: {
      value: vi.fn(() => [
        new StaticRange({
          startContainer: textNode,
          startOffset: 3,
          endContainer: textNode,
          endOffset: 3,
        }),
      ]),
      configurable: true,
    },
  });
  const getSelectionSpy = vi
    .spyOn(document, "getSelection")
    .mockReturnValue(composedSelection);

  try {
    fireEvent.keyDown(editable, { key: "ArrowDown" });
    Transforms.select(editor, { path: [0, 0], offset: 3 });

    expect(getRangeAt).not.toHaveBeenCalled();
    expect(scrollSelectionIntoView).not.toHaveBeenCalled();
  } finally {
    getSelectionSpy.mockRestore();
    host.remove();
  }
});
