<script setup lang="ts">
import {
  Slate,
  Editable,
  type RenderElementProps,
  type RenderLeafProps,
  withVue,
  createVueEditor,
} from "slate-vue3";
import { Editor, Node, Path, Transforms } from "slate";
import {
  getRemoteCaretsOnLeaf,
  getRemoteCursorsOnLeaf,
  useDecorateRemoteCursors,
  withCursors,
  withYHistory,
  withYjs,
  YjsEditor,
} from "slate-vue3/yjs";
import { CSSProperties, h, onMounted, onUnmounted, VNodeChild } from "vue";
import { XmlText } from "yjs";
import { CustomElement } from "../../../custom-types";
import Toolbar from "../../../components/Toolbar.vue";
import MarkButton from "../richtext/MarkButton.vue";
import BlockButton from "../richtext/BlockButton.vue";
import AlignButton from "../richtext/AlignButton.vue";
import { LiveblocksYjsProvider } from "@liveblocks/yjs";
import { Text } from "slate";
import { randomCursorData } from "../remote-cursor/fake";

const initialValue: CustomElement[] = [
  {
    type: "paragraph",
    children: [{ text: "" }],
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
    case "blockquote":
      return h("blockquote", attributes, children);

    case "bulleted-list":
      return h("ul", attributes, children);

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

function addAlpha(hexColor: string, opacity: number): string {
  const normalized = Math.round(Math.min(Math.max(opacity, 0), 1) * 255);
  return hexColor + normalized.toString(16).toUpperCase();
}

const renderLeaf = ({ leaf, attributes, children }: RenderLeafProps) => {
  let _children: VNodeChild = children;
  let style: CSSProperties = {};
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
  getRemoteCursorsOnLeaf<{ name: string; color: string }, Text>(leaf).forEach(
    (cursor) => {
      if (cursor.data) {
        style.backgroundColor = addAlpha(cursor.data.color, 0.5);
        attributes.contenteditable = false;
        attributes.unselectable = "on";
      }
    },
  );

  getRemoteCaretsOnLeaf<{ name: string; color: string }, Text>(leaf).forEach(
    (caret) => {
      if (caret.data) {
        const backgroundColor = caret.data.color;
        style = { position: "absolute", fontWeight: "normal" };
        _children = [
          h("span", {
            contenteditable: false,
            className: "cursor",
            style: {
              backgroundColor,
            },
          }),
          h(
            "span",
            {
              contenteditable: false,
              className: "label",
              style: {
                backgroundColor,
                transform: "translateY(-100%)",
              },
            },
            [caret.data.name],
          ),
          children,
        ];
      }
    },
  );

  return h(
    "code" in leaf ? "code" : "bold" in leaf ? "strong" : "span",
    { ...attributes, style },
    _children,
  );
};

const props = defineProps<{
  sharedType: XmlText;
  provider: LiveblocksYjsProvider;
}>();

const editor = withCursors(
  withYHistory(withYjs(withVue(createVueEditor()), props.sharedType)),
  props.provider.awareness,
  {
    data: randomCursorData(),
  },
);
editor.children = initialValue;
const { normalizeNode } = editor;
editor.normalizeNode = (entry: [Node, Path]) => {
  const [node] = entry;

  if (Editor.isEditor(node) && node.children.length === 0) {
    Transforms.insertNodes(editor, initialValue[0], { at: [0] });
  }
  normalizeNode(entry);
};

onMounted(() => {
  YjsEditor.connect(editor);
});
onUnmounted(() => {
  YjsEditor.disconnect(editor);
});
const decorate = useDecorateRemoteCursors(editor, true);
</script>

<template>
  <Slate :editor :render-element :render-leaf :decorate>
    <Toolbar>
      <MarkButton format="bold" icon="format_bold" />
      <MarkButton format="italic" icon="format_italic" />
      <MarkButton format="underline" icon="format_underlined" />
      <MarkButton format="code" icon="code" />
      <BlockButton format="heading" :depth="1" icon="looks_one" />
      <BlockButton format="heading" :depth="2" icon="looks_two" />
      <BlockButton format="blockquote" icon="format_quote" />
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
<style>
.cursor {
  background: black;
  width: 2px;
  position: absolute;
  height: 100%;
  top: 0;
}

.label {
  transform: translateY(-100%);
  background: gray;
  position: absolute;
  font-size: 14px;
  color: white;
  white-space: nowrap;
  top: 0;
  border-radius: 4px;
  border-bottom-left-radius: 0;
  padding: 6px 2px;
}

.selection {
  position: absolute;
  background-color: rgba(255, 0, 0, 0.5);
  cursor: none;
}
</style>
