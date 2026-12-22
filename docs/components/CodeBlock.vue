<template>
  <code>
    <slot />
    <button class="copy-btn" @click="handleCopy">Copy</button>
  </code>
</template>
<script setup lang="ts">
import { Node } from "slate";
import type { CodeBlockElement } from "../custom-types";
const props = defineProps<{
  element: CodeBlockElement;
}>();

const handleCopy = () => {
  navigator.clipboard.writeText(
    props.element.children.map((line) => Node.string(line)).join("\n"),
  );
};
</script>
<style>
.slate-markdown code * {
  line-height: 1.6;
  font-family: __Consolas;
  font-weight: 500;
  font-size: 14px;
}

.slate-markdown .copy-btn {
  position: absolute;
  right: 10px;
  top: 10px;
  cursor: pointer;
  border: 1px solid gainsboro;
  border-radius: 4px;
  padding: 0 6px;
  line-height: 1.4;
}

.slate-markdown .copy-btn:hover {
  background-color: white;
}

.slate-markdown .copy-btn:active {
  background-color: gray;
}

.slate-markdown code {
  position: relative;
  display: block;
  background-color: rgb(246, 248, 250);
  font-family: __Consolas;
  margin: 0;
  block-size: auto;
  padding: 10px;
  margin-top: 15px;
}

code[class*="language-"],
pre[class*="language-"] {
  color: black;
  background: none;
  text-shadow: 0 1px white;
  font-family: __Consolas;
  font-size: 1em;
  text-align: left;
  white-space: pre;
  word-spacing: normal;
  word-break: normal;
  word-wrap: normal;
  line-height: 1.5;

  -moz-tab-size: 4;
  -o-tab-size: 4;
  tab-size: 4;

  -webkit-hyphens: none;
  -moz-hyphens: none;
  -ms-hyphens: none;
  hyphens: none;
}

pre[class*="language-"]::-moz-selection,
pre[class*="language-"] ::-moz-selection,
code[class*="language-"]::-moz-selection,
code[class*="language-"] ::-moz-selection {
  text-shadow: none;
  background: #b3d4fc;
}

pre[class*="language-"]::selection,
pre[class*="language-"] ::selection,
code[class*="language-"]::selection,
code[class*="language-"] ::selection {
  text-shadow: none;
  background: #b3d4fc;
}

@media print {
  code[class*="language-"],
  pre[class*="language-"] {
    text-shadow: none;
  }
}

/* Code blocks */
pre[class*="language-"] {
  padding: 1em;
  margin: 0.5em 0;
  overflow: auto;
}

:not(pre) > code[class*="language-"],
pre[class*="language-"] {
  background: #f5f2f0;
}

/* Inline code */
:not(pre) > code[class*="language-"] {
  padding: 0.1em;
  border-radius: 0.3em;
  white-space: normal;
}

.token.comment,
.token.prolog,
.token.doctype,
.token.cdata {
  color: slategray;
}

.token.punctuation {
  color: #999;
}

.token.namespace {
  opacity: 0.7;
}

.token.property,
.token.tag,
.token.boolean,
.token.number,
.token.constant,
.token.symbol,
.token.deleted {
  color: #905;
}

.token.selector,
.token.attr-name,
.token.string,
.token.char,
.token.builtin,
.token.inserted {
  color: #690;
}

.token.operator,
.token.entity,
.token.url,
.language-css .token.string,
.style .token.string {
  color: #9a6e3a;
  /* This background color was intended by the author of this theme. */
  background: hsla(0, 0%, 100%, 0.5);
}

.token.atrule,
.token.attr-value,
.token.keyword {
  color: #07a;
}

.token.function,
.token.class-name {
  color: #dd4a68;
}

.token.regex,
.token.important,
.token.variable {
  color: #e90;
}

.token.important,
.token.bold {
  font-weight: bold;
}

.token.italic {
  font-style: italic;
}

.token.entity {
  cursor: help;
}
</style>
