import { Descendant, Transforms } from "slate";
import {
  withVue,
  Editable,
  Slate,
  type RenderLeafProps,
  createVueEditor,
} from "slate-vue3";
import { IS_FOCUSED } from "slate-vue3/dom";
import { render } from "@testing-library/vue";
import { defineComponent, h, nextTick, ref } from "vue";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

Object.defineProperty(HTMLElement.prototype, "isContentEditable", {
  get() {
    return (
      this.closest("[contenteditable]")?.getAttribute("contenteditable") ===
      "true"
    );
  },
});

const initialValue: Descendant[] = [{ children: [{ text: "hello world" }] }];

const setup = async (replaceLeaf = false) => {
  const editor = withVue(createVueEditor());
  const revision = ref(0);
  const renderLeaf = ({ attributes, children }: RenderLeafProps) =>
    h(replaceLeaf && revision.value ? "em" : "span", attributes, children);
  const App = defineComponent({
    setup() {
      return () =>
        h(
          Slate,
          { editor, initialValue, renderLeaf },
          {
            default: () => h(Editable, { "data-revision": revision.value }),
          },
        );
    },
  });
  const view = render(App);
  const editable = view.container.querySelector(
    '[contenteditable="true"]',
  ) as HTMLElement;
  const text = editable.querySelector("[data-slate-string]")!.firstChild!;
  const selection = window.getSelection()!;

  editable.focus();
  IS_FOCUSED.set(editor, true);
  selection.collapse(text, 0);
  Transforms.select(editor, { path: [0, 0], offset: 0 });
  await nextTick();
  await vi.advanceTimersByTimeAsync(101);

  return {
    editor,
    selection,
    text,
    rerender: async () => {
      revision.value = 1;
      await nextTick();
    },
  };
};

describe("Editable with a newer DOM selection", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  test("preserves the native selection before selectionchange fires", async () => {
    const { editor, selection, text, rerender } = await setup();

    selection.extend(text, 2);
    expect(editor.selection?.focus.offset).toBe(0);
    await rerender();

    expect(selection.toString()).toBe("he");
    expect(editor.selection?.focus.offset).toBe(2);
  });

  test("preserves a native selection newer than the last selectionchange read", async () => {
    const { editor, selection, text, rerender } = await setup();

    selection.extend(text, 1);
    document.dispatchEvent(new Event("selectionchange"));
    vi.advanceTimersByTime(1);
    expect(editor.selection?.focus.offset).toBe(1);
    selection.extend(text, 2);
    await rerender();

    expect(selection.toString()).toBe("he");
    expect(editor.selection?.focus.offset).toBe(2);
  });

  test("restores the model selection after the rendered leaf is replaced", async () => {
    const { editor, selection, text, rerender } = await setup(true);

    Transforms.select(editor, { path: [0, 0], offset: 4 });
    await nextTick();
    await vi.advanceTimersByTimeAsync(101);
    expect(selection.focusOffset).toBe(4);

    await rerender();

    expect(text.isConnected).toBe(false);
    expect(selection.isCollapsed).toBe(true);
    expect(selection.focusOffset).toBe(4);
    expect(editor.selection?.focus.offset).toBe(4);
  });

  test("applies a programmatic selection instead of an unreported native selection", async () => {
    const { editor, selection, text, rerender } = await setup();

    selection.extend(text, 2);
    Transforms.select(editor, { path: [0, 0], offset: 4 });
    await rerender();

    expect(selection.isCollapsed).toBe(true);
    expect(selection.focusOffset).toBe(4);
    expect(editor.selection?.focus.offset).toBe(4);
  });
});
