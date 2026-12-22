import { render } from "@testing-library/vue";
import { describe, expect, test } from "vitest";
import { IS_FOCUSED } from "slate-vue3/dom";
import { h, nextTick } from "vue";
import { withVue, Editable, Slate, createVueEditor } from "slate-vue3";
import { Descendant } from "slate";

const initialValue: Descendant[] = [
  { type: "paragraph", children: [{ text: "hello" }] },
];

describe("Editable with an empty DOM selection", () => {
  test("drops a stale selection of a focused editor without a DOM selection", async () => {
    const editor = withVue(createVueEditor());
    const { container } = render(Slate, {
      props: {
        editor,
        initialValue,
      },
      slots: {
        default: () => h(Editable),
      },
    });

    (
      container.querySelector('[contenteditable="true"]') as HTMLElement
    ).focus();
    IS_FOCUSED.set(editor, true);
    window.getSelection()!.removeAllRanges();

    editor.selection = {
      anchor: { path: [5, 0], offset: 0 },
      focus: { path: [5, 0], offset: 0 },
    };

    editor.onChange();
    await nextTick();
    expect(editor.selection).toBeNull();
  });
});
