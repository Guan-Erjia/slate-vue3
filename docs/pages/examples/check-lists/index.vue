<script setup lang="ts">
import { Slate, Editable, useInheritRef, createVueEditor } from "slate-vue3";
import { h } from "vue";
import { type RenderElementProps, withVue } from "slate-vue3";
import { CustomElement } from "../../../custom-types";
import CheckListItem from "./CheckListsItem.vue";
import { withChecklists } from "./plugin";
import { withHistory } from "slate-history";

const initialValue: CustomElement[] = [
  {
    type: "paragraph",
    children: [
      {
        text: "With Slate you can build complex block types that have their own embedded content and behaviors, like rendering checkboxes inside check list items!",
      },
    ],
  },
  {
    type: "check-list-item",
    checked: true,
    children: [{ text: "Slide to the left." }],
  },
  {
    type: "check-list-item",
    checked: true,
    children: [{ text: "Slide to the right." }],
  },
  {
    type: "check-list-item",
    checked: false,
    children: [{ text: "Criss-cross." }],
  },
  {
    type: "check-list-item",
    checked: true,
    children: [{ text: "Criss-cross!" }],
  },
  {
    type: "check-list-item",
    checked: false,
    children: [{ text: "Cha cha real smooth…" }],
  },
  {
    type: "check-list-item",
    checked: false,
    children: [{ text: "Let's go to work!" }],
  },
  {
    type: "paragraph",
    children: [{ text: "Try it out for yourself!" }],
  },
];

const renderElement = ({
  attributes,
  children,
  element,
}: RenderElementProps) => {
  switch (element.type) {
    case "check-list-item":
      return h(
        CheckListItem,
        { element, ...useInheritRef(attributes) },
        () => children,
      );
    default:
      return h("p", attributes, children);
  }
};

const editor = withHistory(withChecklists(withVue(createVueEditor())));
editor.children = initialValue;
</script>

<template>
  <Slate :editor :render-element>
    <Editable placeholder="Enter some rich text…" spellcheck />
  </Slate>
</template>
