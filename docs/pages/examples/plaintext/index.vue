<script setup lang="ts">
import { Slate, Editable, withVue, createVueEditor } from "slate-vue3";
import { Descendant } from "slate";
import { withHistory } from "slate-history";

const initialValue: Descendant[] = [
  {
    type: "paragraph",
    children: [
      { text: "This is editable plain text, just like a <textarea>!" },
    ],
  },
];

const editor = withHistory(withVue(createVueEditor()));
editor.children = initialValue;
</script>

<template>
  <Slate :editor>
    <Editable
      aria-label="Plain text editor"
      placeholder="Enter some plain text..."
    />
  </Slate>
</template>
