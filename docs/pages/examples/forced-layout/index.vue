<script setup lang="ts">
import {
  Slate,
  Editable,
  type RenderElementProps,
  withVue,
  createVueEditor,
} from "slate-vue3";
import { h } from "vue";
import {
  TitleElement,
  ParagraphElement,
  CustomEditor,
} from "../../../custom-types";
import { Editor, Transforms, Node, Descendant } from "slate";
import { withHistory } from "slate-history";

const withLayout = (editor: CustomEditor) => {
  const { normalizeNode } = editor;
  editor.normalizeNode = ([node, path]) => {
    if (path.length === 0) {
      if (editor.children.length <= 1 && Editor.string(editor, [0, 0]) === "") {
        const title: TitleElement = {
          type: "title",
          children: [{ text: "Untitled" }],
        };
        Transforms.insertNodes(editor, title, {
          at: path.concat(0),
          select: true,
        });
      }

      if (editor.children.length < 2) {
        const paragraph: ParagraphElement = {
          type: "paragraph",
          children: [{ text: "" }],
        };
        Transforms.insertNodes(editor, paragraph, { at: path.concat(1) });
      }

      for (const [child, childPath] of Node.children(editor, path)) {
        const slateIndex = childPath[0];
        const enforceType = (type: "paragraph" | "title") => {
          if (Node.isElement(child) && child.type !== type) {
            const newProperties = { type };
            Transforms.setNodes(editor, newProperties, {
              at: childPath,
            });
          }
        };

        switch (slateIndex) {
          case 0:
            enforceType("title");
            break;
          case 1:
            enforceType("paragraph");
        }
      }
    }

    return normalizeNode([node, path]);
  };

  return editor;
};

const initialValue: Descendant[] = [
  {
    type: "title",
    children: [{ text: "Enforce Your Layout!" }],
  },
  {
    type: "paragraph",
    children: [
      {
        text: "This example shows how to enforce your layout with domain-specific constraints. This document will always have a title block at the top and at least one paragraph in the body. Try deleting them and see what happens!",
      },
    ],
  },
];

const renderElement = ({
  attributes,
  children,
  element,
}: RenderElementProps) => {
  switch (element.type) {
    case "title":
      return h("h2", attributes, children);
    default:
      return h("p", attributes, children);
  }
};
const editor = withHistory(withLayout(withVue(createVueEditor())));
editor.children = initialValue;
</script>

<template>
  <Slate :editor :render-element>
    <Editable
      placeholder="Enter a title…"
      aria-label="Document with a forced title"
      spellcheck
    />
  </Slate>
</template>
