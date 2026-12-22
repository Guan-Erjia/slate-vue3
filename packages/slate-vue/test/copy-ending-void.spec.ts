import { render } from "@testing-library/vue";
import { nextTick } from "vue";
import { Descendant, Editor, Transforms } from "slate";
import { h } from "vue";
import {
  withVue,
  Editable,
  RenderElementProps,
  Slate,
  createVueEditor,
} from "slate-vue3";
import { describe, expect, it } from "vitest";

describe("copying a range ending in a void", () => {
  for (const inline of [false, true]) {
    it(`restores the trailing ${
      inline ? "mention" : "image"
    } from HTML alone`, async () => {
      const editor = withVue(createVueEditor());
      editor.isVoid = (element) => "id" in element;
      editor.isInline = (element) => inline && editor.isVoid(element);
      const text = { text: "before" };
      const token = { id: "42", children: [{ text: "" }] };
      const value: Descendant[] = inline
        ? [{ children: [text, token, { text: "" }] }]
        : [{ children: [text] }, token];

      const renderElement = ({
        attributes,
        children,
        element,
      }: RenderElementProps) =>
        editor.isVoid(element)
          ? h("span", { ...attributes, contentEditable: false }, [
              children,
              inline ? "@Kim" : "photo",
            ])
          : h("p", attributes, [children]);

      render(Slate, {
        props: {
          editor,
          initialValue: value,
          renderElement,
        },
        slots: {
          default: () => h(Editable),
        },
      });

      const start = Editor.start(editor, []);
      const end = Editor.end(editor, inline ? [0, 1] : [1]);
      Transforms.select(
        editor,
        inline ? { anchor: end, focus: start } : { anchor: start, focus: end },
      );
      await nextTick();
      const data: Record<string, string> = {};
      editor.setFragmentData({
        getData: (type) => data[type] ?? "",
        setData: (type, value) => {
          data[type] = value;
        },
      } as DataTransfer);

      const label = inline ? "@Kim" : "photo";
      expect(data["text/html"]).toContain(label);
      expect(data["text/plain"]).toBe(inline ? "before@Kim" : "before\nphoto");

      const target = withVue(createVueEditor());
      target.isVoid = editor.isVoid;
      target.isInline = editor.isInline;
      target.children = [{ children: [{ text: "" }] }];
      Transforms.select(target, Editor.start(target, []));
      const html = {
        getData: (type: string) => (type === "text/html" ? data[type] : ""),
      };
      expect(target.insertFragmentData(html as DataTransfer)).toBe(true);
      expect(target.children).toEqual(value);
    });
  }
});
