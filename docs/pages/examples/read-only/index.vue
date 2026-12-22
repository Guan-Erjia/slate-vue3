<script setup lang="ts">
import { Descendant } from "slate";
import { Slate, Editable, withVue, createVueEditor } from "slate-vue3";
import { withHistory } from "slate-history";

const initialValue: Descendant[] = [
  {
    type: "paragraph",
    children: [
      {
        text: "This example shows what happens when the Editor is set to readOnly, it is not editable",
      },
    ],
  },
];

const editor = withHistory(withVue(createVueEditor()));
editor.children = initialValue;
</script>

<template>
  <Slate :editor>
    <Editable :read-only="true" placeholder="Enter some plain text..." />
  </Slate>
</template>
