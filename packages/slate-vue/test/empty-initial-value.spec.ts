import { render } from "@testing-library/vue";
import { Editor, Transforms } from "slate";
import { withVue, Editable, Slate, createVueEditor } from "slate-vue3";
import { describe, expect, test } from "vitest";
import { h } from "vue";

describe("an empty initialValue", () => {
  test("loads one empty block so the editor can hold a cursor and take input", async () => {
    const editor = withVue(createVueEditor());

    render(Slate, {
      props: {
        editor,
        initialValue: [],
      },
      slots: {
        default: h(Editable),
      },
    });

    expect(editor.children).toEqual([{ children: [{ text: "" }] }]);

    Transforms.select(editor, Editor.start(editor, []));
    editor.insertText("typed");

    expect(Editor.string(editor, [])).toBe("typed");
  });

  test("keeps a non-empty initialValue as given", () => {
    const editor = withVue(createVueEditor());
    const initialValue = [{ children: [{ text: "kept" }] }];
    editor.children = initialValue;

    render(Slate, {
      props: {
        editor,
      },
      slots: {
        default: h(Editable),
      },
    });

    expect(editor.children).toBe(initialValue);
  });
});
