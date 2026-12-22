import { render } from "@testing-library/vue";
import { Descendant, Editor, Transforms } from "slate";
import {
  withVue,
  Editable,
  RenderLeafProps,
  Slate,
  createVueEditor,
} from "slate-vue3";
import * as SlateDOM from "slate-vue3/dom";
import { afterEach, expect, test, vi } from "vitest";
import { h, nextTick } from "vue";

const mockState = vi.hoisted(() => ({
  isAndroid: false,
}));

vi.mock("slate-vue3/dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("slate-vue3/dom")>();
  return {
    ...actual,
    get IS_ANDROID() {
      return mockState.isAndroid;
    },
    IS_CHROME: false,
  };
});

afterEach(() => {
  vi.restoreAllMocks();
  // 每次测试结束后，恢复 IS_ANDROID 的默认值
  mockState.isAndroid = false;
});

const setup = (container?: HTMLElement) => {
  const editor = withVue(createVueEditor());
  const initialValue: Descendant[] = [{ children: [{ text: "正文" }] }];

  const renderLeaf =
    (revision: string) =>
    ({ attributes, children }: RenderLeafProps) =>
      h("span", { ...attributes, "data-revision": revision }, children);

  const view = render(Slate, {
    props: { editor, initialValue, renderLeaf: renderLeaf("before") },
    slots: { default: () => h(Editable) },
    container,
  });

  const textbox =
    view.container.querySelector<HTMLElement>('[role="textbox"]')!;
  const leaf = textbox.querySelector("[data-slate-string]")!;
  return {
    editor,
    textbox,
    leaf,
    rerender: () => view.rerender({ renderLeaf: renderLeaf("during") }),
    unmount: view.unmount,
  };
};

const startComposition = async (fixture: ReturnType<typeof setup>) => {
  const { editor, textbox, leaf } = fixture;
  textbox.focus();
  Transforms.select(editor, Editor.end(editor, []));

  const nativeText = leaf.firstChild as Text;
  const selection = document.getSelection()!;
  SlateDOM.IS_COMPOSING.set(editor, true);
  nativeText.appendData("pin");
  selection.collapse(nativeText, nativeText.length);
  return { nativeText, selection };
};

test("keeps preedit and its selection across a host render outside Chrome", async () => {
  const fixture = setup();
  const { editor, leaf, rerender } = fixture;
  const { nativeText, selection } = await startComposition(fixture);
  await rerender();

  expect(leaf.closest("[data-revision]")?.getAttribute("data-revision")).toBe(
    "during",
  );
  expect(leaf.firstChild).toBe(nativeText);
  expect(leaf.textContent).toBe("正文pin");
  expect(selection.anchorNode).toBe(nativeText);
  expect(selection.anchorOffset).toBe(5);
  expect(Editor.string(editor, [])).toBe("正文");

  SlateDOM.IS_COMPOSING.set(editor, false);
  Transforms.insertText(editor, "拼");
  await nextTick();
  expect(leaf.textContent).toBe("正文拼");
  expect(Editor.string(editor, [])).toBe("正文拼");
});

test("reconciles an actual model edit during desktop composition", async () => {
  const fixture = setup();
  const { editor, leaf } = fixture;
  const { nativeText } = await startComposition(fixture);

  Transforms.insertText(editor, "!", { at: { path: [0, 0], offset: 0 } });
  await nextTick();

  expect(SlateDOM.IS_COMPOSING.get(editor)).toBe(true);
  expect(leaf.textContent).toBe("!正文");
  expect(leaf.firstChild).not.toBe(nativeText);
});

test("preserves the Android composing node while model edits are buffered", async () => {
  mockState.isAndroid = true;

  const fixture = setup();
  const { editor, leaf, rerender } = fixture;
  const { nativeText } = await startComposition(fixture);

  Transforms.insertText(editor, "!", { at: { path: [0, 0], offset: 0 } });
  await nextTick();

  expect(Editor.string(editor, [])).toBe("!正文");
  expect(leaf.textContent).toBe("正文pin");
  expect(leaf.firstChild).toBe(nativeText);

  SlateDOM.IS_COMPOSING.set(editor, false);
  await rerender();
  expect(leaf.textContent).toBe("!正文");
});

test.each([false, true])(
  "keeps shadow preedit (Android: %s)",
  async (isAndroid) => {
    mockState.isAndroid = isAndroid;

    const host = document.createElement("div");
    document.body.appendChild(host);
    const shadowRoot = host.attachShadow({ mode: "open" });
    const container = document.createElement("div");
    shadowRoot.appendChild(container);
    const { editor, leaf, rerender, unmount } = setup(container);

    try {
      const nativeText = leaf.firstChild as Text;
      const getSelection = vi.fn(() => ({ anchorNode: nativeText }));
      Object.defineProperty(shadowRoot, "getSelection", {
        value: getSelection,
      });
      document.getSelection()!.collapse(host);
      expect(document.getSelection()!.anchorNode).toBe(host);
      SlateDOM.IS_COMPOSING.set(editor, true);
      nativeText.appendData("pin");

      await rerender();
      expect(getSelection).toHaveBeenCalled();
      expect(leaf.firstChild).toBe(nativeText);
      expect(leaf.textContent).toBe("正文pin");
    } finally {
      unmount();
      host.remove();
    }
  },
);
