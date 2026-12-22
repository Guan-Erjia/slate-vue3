<script setup lang="ts">
import { h, ref } from "vue";
import {
  Slate,
  Editable,
  withVue,
  useInheritRef,
  type RenderElementProps,
  createVueEditor,
} from "slate-vue3";
import type { Descendant, Editor, Element } from "slate";
import { withHistory } from "slate-history";

const withInlineVoids = (editor: Editor) => {
  const { isInline, isVoid } = editor;
  editor.isInline = (element: Element) => {
    return element.type === "editable-void" ? true : isInline(element);
  };
  editor.isVoid = (element: Element) => {
    return element.type === "editable-void" ? true : isVoid(element);
  };
  return editor;
};

const editor = withInlineVoids(withHistory(withVue(createVueEditor())));

const initialValue: Descendant[] = [
  {
    type: "paragraph",
    children: [
      { text: "Before " },
      { type: "editable-void", children: [{ text: "" }] },
      { text: " after" },
    ],
  },
];

const inputValue = ref("");

const renderElement = (props: RenderElementProps) => {
  const { attributes, children, element } = props;

  if (element.type === "editable-void") {
    const inheritedAttrs = useInheritRef(attributes);

    return h("span", inheritedAttrs, [
      h("span", { contentEditable: false }, [
        h("input", {
          "aria-label": "Field",
          value: inputValue.value,
          onInput: (e: Event) => {
            inputValue.value = (e.target as HTMLInputElement).value;
          },
        }),
      ]),
      children,
    ]);
  }

  return h("p", attributes, children);
};
</script>

<template>
  <Slate :editor="editor" :initial-value :render-element="renderElement">
    <Editable />
  </Slate>
</template>
