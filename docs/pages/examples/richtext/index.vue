<script setup lang="ts">
import {
  Slate,
  Editable,
  type RenderElementProps,
  type RenderLeafProps,
  withVue,
  createVueEditor,
} from "slate-vue3";
import { CSSProperties, h } from "vue";
import Toolbar from "../../../components/Toolbar.vue";
import MarkButton from "./MarkButton.vue";
import BlockButton from "./BlockButton.vue";
import AlignButton from "./AlignButton.vue";
import { CustomElement } from "../../../custom-types.js";
import { withHistory } from "slate-history";
import { Editor, Transforms, Range, Element } from "slate";

const initialValue: CustomElement[] = [
  {
    type: "paragraph",
    children: [
      { text: "This is editable " },
      { text: "rich", bold: true },
      { text: " text, " },
      { text: "much", italic: true },
      { text: " better than a " },
      { text: "<textarea>", code: true },
      { text: "!" },
    ],
  },
  {
    type: "paragraph",
    children: [
      {
        text: "Since it's rich text, you can do things like turn a selection of text ",
      },
      { text: "bold", bold: true },
      {
        text: ", or add a semantically rendered block quote in the middle of the page, like this:",
      },
    ],
  },
  {
    type: "block-quote",
    children: [{ text: "A wise quote." }],
  },
  {
    type: "paragraph",
    align: "center",
    children: [{ text: "Try it out for yourself!" }],
  },
];

const renderElement = ({
  attributes: attrs,
  children,
  element,
}: RenderElementProps) => {
  const attributes = {
    ...attrs,
    style: {
      ["text-align"]: "align" in element ? element.align || "left" : "",
    },
  };
  switch (element.type) {
    case "block-quote":
      return h("blockquote", attributes, children);

    case "bulleted-list":
      return h("ul", attributes, children);

    case "heading-one":
      return h("h1", attributes, children);

    case "heading":
      return h(`h${element.depth}`, attributes, children);

    case "list-item":
      return h("li", attributes, children);

    case "numbered-list":
      return h("ol", attributes, children);

    default:
      return h("p", attributes, children);
  }
};

const renderLeaf = ({ leaf, attributes, children }: RenderLeafProps) => {
  const style: CSSProperties = {};
  if ("bold" in leaf) {
    style.fontWeight = "bold";
  }
  if ("italic" in leaf) {
    style.fontStyle = "italic";
  }
  if ("underline" in leaf) {
    style.borderBottom = "1px solid black";
  }
  if ("delete" in leaf) {
    style.textDecoration = "line-through";
  }
  return h(
    "code" in leaf ? "code" : "bold" in leaf ? "strong" : "span",
    { ...attributes, style },
    children,
  );
};

const LIST_TYPES = ["numbered-list", "bulleted-list"] as const;

const isListType = (type: string) =>
  (LIST_TYPES as readonly string[]).includes(type);

const withRichText = (editor: Editor) => {
  const { deleteFragment, normalizeNode } = editor;

  editor.normalizeNode = (entry, options) => {
    const [node, path] = entry;

    if (Element.isElement(node) && isListType(node.type as string)) {
      for (const [index, child] of node.children.entries()) {
        if (Element.isElement(child) && isListType(child.type as string)) {
          Transforms.unwrapNodes(editor, { at: path.concat(index) });
          return;
        }
      }
    }

    normalizeNode(entry, options);
  };

  editor.deleteFragment = (direction) => {
    const { selection } = editor;

    if (selection && Range.isExpanded(selection)) {
      const [start, end] = Range.edges(selection);

      if (Editor.isStart(editor, start, []) && Editor.isEnd(editor, end, [])) {
        Editor.withoutNormalizing(editor, () => {
          Transforms.removeNodes(editor, {
            at: [],
            match: (node) => Element.isElement(node),
            mode: "highest",
          });
          Transforms.insertNodes(
            editor,
            { type: "paragraph", children: [{ text: "" }] },
            { at: [0], select: true },
          );
        });
        return;
      }
    }

    deleteFragment(direction);
  };

  return editor;
};

const editor = withRichText(withHistory(withVue(createVueEditor())));
editor.children = initialValue;
</script>

<template>
  <Slate :editor :render-element :render-leaf>
    <Toolbar>
      <MarkButton format="bold" icon="format_bold" />
      <MarkButton format="italic" icon="format_italic" />
      <MarkButton format="underline" icon="format_underlined" />
      <MarkButton format="code" icon="code" />
      <BlockButton format="heading" :depth="1" icon="looks_one" />
      <BlockButton format="heading" :depth="2" icon="looks_two" />
      <BlockButton format="block-quote" icon="format_quote" />
      <BlockButton format="numbered-list" icon="format_list_numbered" />
      <BlockButton format="bulleted-list" icon="format_list_bulleted" />
      <AlignButton direction="left" icon="format_align_left" />
      <AlignButton direction="center" icon="format_align_center" />
      <AlignButton direction="right" icon="format_align_right" />
      <AlignButton direction="justify" icon="format_align_justify" />
    </Toolbar>
    <Editable placeholder="Enter some rich text…" spellcheck />
  </Slate>
</template>
