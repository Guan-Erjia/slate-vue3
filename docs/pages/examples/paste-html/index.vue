<script setup lang="ts">
import {
  Slate,
  Editable,
  useInheritRef,
  withVue,
  createVueEditor,
} from "slate-vue3";
import type { RenderElementProps, RenderLeafProps } from "slate-vue3";
import { jsx } from "slate-hyperscript";
import { h } from "vue";
import ImageElement from "./ImageElement.vue";
import { Descendant, Transforms, Node } from "slate";
import { withHistory } from "slate-history";
import { CustomEditor } from "../../../custom-types";

const allowedSchemes = ["http:", "https:", "mailto:", "tel:"];

// COMPAT: `B` is omitted here because Google Docs uses `<b>` in weird ways.
interface TextAttributes {
  code?: boolean;
  strikethrough?: boolean;
  italic?: boolean;
  bold?: boolean;
  underline?: boolean;
}

const ELEMENT_TAGS = {
  A: (el: HTMLLinkElement) => ({ type: "link", url: el.getAttribute("href") }),
  BLOCKQUOTE: () => ({ type: "block-quote" }),
  H1: () => ({ type: "heading", depth: 1 }),
  H2: () => ({ type: "heading", depth: 2 }),
  H3: () => ({ type: "heading", depth: 3 }),
  H4: () => ({ type: "heading", depth: 4 }),
  H5: () => ({ type: "heading", depth: 5 }),
  H6: () => ({ type: "heading", depth: 6 }),
  IMG: (el: HTMLImageElement) => ({
    type: "image",
    url: el.getAttribute("src"),
  }),
  LI: () => ({ type: "list-item" }),
  OL: () => ({ type: "numbered-list" }),
  P: () => ({ type: "paragraph" }),
  PRE: () => ({ type: "code-block" }),
  UL: () => ({ type: "bulleted-list" }),
};

const TEXT_TAGS = {
  CODE: () => ({ code: true }),
  DEL: () => ({ strikethrough: true }),
  EM: () => ({ italic: true }),
  I: () => ({ italic: true }),
  S: () => ({ strikethrough: true }),
  STRONG: () => ({ bold: true }),
  U: () => ({ underline: true }),
};

const applyTextAttributes = (child: any, attrs: TextAttributes): any =>
  Node.isElement(child)
    ? {
        ...child,
        children: child.children.map((grandchild: any) =>
          applyTextAttributes(grandchild, attrs),
        ),
      }
    : jsx("text", attrs, child);

const BLOCK_TAGS = new Set([
  "BLOCKQUOTE",
  "DIV",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "LI",
  "OL",
  "P",
  "PRE",
  "UL",
]);

const deserialize = (el: any): any => {
  if (el.nodeType === 3) {
    if (
      /^[\t\n\r ]*$/.test(el.textContent ?? "") &&
      ["BODY", "DIV", "BLOCKQUOTE", "UL", "OL"].includes(
        el.parentElement?.nodeName ?? "",
      ) &&
      [el.previousSibling, el.nextSibling].some(
        (sibling) => sibling && BLOCK_TAGS.has(sibling.nodeName),
      )
    ) {
      return null;
    }

    return el.textContent;
  } else if (el.nodeType !== 1) {
    return null;
  } else if (el.nodeName === "BR") {
    return "\n";
  }

  const nodeName: string = el.nodeName;
  let parent = el;

  if (
    nodeName === "PRE" &&
    el.childNodes[0] &&
    el.childNodes[0].nodeName === "CODE"
  ) {
    parent = el.childNodes[0];
  }
  let children = Array.from(parent.childNodes).map(deserialize).flat();

  if (children.length === 0) {
    children = [{ text: "" }];
  }

  if (el.nodeName === "BODY") {
    return jsx("fragment", {}, children);
  }

  if (nodeName in ELEMENT_TAGS) {
    const attrs = ELEMENT_TAGS[nodeName as keyof typeof ELEMENT_TAGS](el);

    if (
      nodeName === "P" &&
      children.some((child) => Node.isElement(child) && child.type === "image")
    ) {
      const blocks: Descendant[] = [];
      let paragraphChildren: (Descendant | string | null)[] = [];

      for (const child of children) {
        if (Node.isElement(child) && child.type === "image") {
          if (paragraphChildren.length > 0) {
            blocks.push(jsx("element", attrs, paragraphChildren));
            paragraphChildren = [];
          }
          blocks.push(child);
        } else {
          paragraphChildren.push(child);
        }
      }

      if (paragraphChildren.length > 0) {
        blocks.push(jsx("element", attrs, paragraphChildren));
      }

      return blocks;
    }

    return jsx("element", attrs, children);
  }

  if (nodeName in TEXT_TAGS) {
    const attrs = TEXT_TAGS[nodeName as keyof typeof TEXT_TAGS]();
    return children.map((child) => applyTextAttributes(child, attrs));
  }

  return children;
};
const withHtml = (editor: CustomEditor) => {
  const { insertData, isInline, isVoid } = editor;

  editor.isInline = (element) =>
    element.type === "link" ? true : isInline(element);

  editor.isVoid = (element) =>
    element.type === "image" ? true : isVoid(element);

  editor.insertData = (data) => {
    const html = data.getData("text/html");

    if (html) {
      const parsed = new DOMParser().parseFromString(html, "text/html");
      const fragment = deserialize(parsed.body);
      Transforms.insertFragment(editor, fragment);
      return;
    }
    insertData(data);
  };

  return editor;
};

const initialValue: Descendant[] = [
  {
    type: "paragraph",
    children: [
      {
        text: "By default, pasting content into a Slate editor will use the clipboard's ",
      },
      { text: "'text/plain'", code: true },
      {
        text: " data. That's okay for some use cases, but sometimes you want users to be able to paste in content and have it maintain its formatting. To do this, your editor needs to handle ",
      },
      { text: "'text/html'", code: true },
      { text: " data. " },
    ],
  },
  {
    type: "paragraph",
    children: [{ text: "This is an example of doing exactly that!" }],
  },
  {
    type: "paragraph",
    children: [
      {
        text: "Try it out for yourself! Copy and paste some rendered HTML rich text content (not the source code) from another site into this editor and it's formatting should be preserved.",
      },
    ],
  },
];

const renderElement = (props: RenderElementProps) => {
  const { attributes, children, element } = props;
  switch (element.type) {
    default:
      return h("p", attributes, children);
    case "block-quote":
      return h("blockquote", attributes, children);
    case "code-block":
      return h("pre", null, h("code", attributes, children));
    case "bulleted-list":
      return h("ul", attributes, children);
    case "heading":
      return h(`h${element.depth}`, attributes, children);
    case "list-item":
      return h("li", attributes, children);
    case "numbered-list":
      return h("ol", attributes, children);
    case "link":
      return h(
        "a",
        {
          ...attributes,
          href: allowedSchemes.includes(new URL(element.url).protocol)
            ? element.url
            : "about:blank",
        },
        children,
      );
    case "image":
      return h(
        ImageElement,
        { element, ...useInheritRef(attributes) },
        children,
      );
  }
};

const renderLeaf = (props: RenderLeafProps) => {
  const { attributes, children, leaf } = props;
  if ("bold" in leaf) {
    return h("strong", attributes, children);
  }
  if ("code" in leaf) {
    return h("code", attributes, children);
  }
  if ("italic" in leaf) {
    return h("em", attributes, children);
  }
  if ("underline" in leaf) {
    return h("u", attributes, children);
  }
  return h("span", attributes, children);
};

const editor = withHistory(withHtml(withVue(createVueEditor())));
editor.children = initialValue;
</script>

<template>
  <Slate :editor :render-element :render-leaf>
    <Editable placeholder="Paste in some HTML..." spellcheck />
  </Slate>
</template>
