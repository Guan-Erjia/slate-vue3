import { Editor, Node, Path, Text, Element } from "slate";
import {
  DOMEditor,
  getSelection,
  IS_ANDROID,
  IS_CHROME,
  IS_COMPOSING,
  IS_FIREFOX,
  MARK_PLACEHOLDER_SYMBOL,
} from "slate-vue3/dom";
import { defineComponent, h, onMounted, onUpdated, ref, watch } from "vue";
import { useEditor } from "../hooks/use-editor";
import { useRenderProps } from "../render/fn";
import { insertAtCaret } from "../utils/insert-at-caret";

export const StringComp = defineComponent({
  name: "slate-string",
  props: ["leaf", "text", "isLast", "parent"],
  setup(props: { leaf: Text; text: Text; isLast: boolean; parent: Element }) {
    const editor = useEditor();
    let textRenderRevision = 0;

    return () => {
      const renderRevision = textRenderRevision++;
      const isMarkPlaceholder = Boolean(props.leaf[MARK_PLACEHOLDER_SYMBOL]);
      // COMPAT: Render text inside void nodes with a zero-width space.
      // So the node can contain selection but the text is not visible.
      if (editor.isVoid(props.parent)) {
        return ZeroWidthString({
          length: Node.string(props.parent).length,
        });
      }
      // COMPAT: If this is the last text node in an empty block, render a zero-
      // width space that will convert into a line break when copying and pasting
      // to support expected plain text.
      const path = DOMEditor.findPath(editor, props.text);
      const parentPath = Path.parent(path);
      if (
        props.leaf.text === "" &&
        props.parent.children[props.parent.children.length - 1] ===
          props.text &&
        !editor.isInline(props.parent) &&
        Editor.string(editor, parentPath) === ""
      ) {
        return ZeroWidthString({
          isLineBreak: true,
          isMarkPlaceholder: isMarkPlaceholder,
        });
      }

      // COMPAT: If the text is empty, it's because it's on the edge of an inline
      // node, so we render a zero-width space so that the selection can be
      // inserted next to it still.
      if (props.leaf.text === "") {
        return ZeroWidthString({
          isMarkPlaceholder: isMarkPlaceholder,
        });
      }

      // COMPAT: Browsers will collapse trailing new lines at the end of blocks,
      // so we need to add an extra trailing new lines to prevent that.
      if (props.isLast && props.leaf.text.endsWith("\n")) {
        return h(TextString, {
          isTrailing: true,
          renderRevision,
          text: props.leaf.text,
        });
      }
      return h(TextString, {
        renderRevision,
        text: props.leaf.text,
      });
    };
  },
});

const TextString = defineComponent({
  name: "slate-text-string",
  props: ["text", "isTrailing", "renderRevision"],
  setup(props: { text: string; isTrailing?: boolean; renderRevision: number }) {
    const editor = useEditor();
    const renderProps = useRenderProps();
    const spanRef = ref<HTMLSpanElement | null>(null);

    const getTextContent = () => {
      return `${props.text ?? ""}${props.isTrailing ? "\n" : ""}`;
    };
    const initialText = getTextContent();
    let previousText = initialText;

    // This is the actual text rendering boundary where we interface with the DOM
    // The text is not rendered as part of the virtual DOM, as since we handle basic character insertions natively,
    // updating the DOM is not a one way dataflow anymore. What we need here is not reconciliation and diffing
    // with previous version of the virtual DOM, but rather diffing with the actual DOM element, and replace the DOM <span> content
    // exactly if and only if its current content does not match our current virtual DOM.
    // Otherwise the DOM TextNode would always be replaced by React as the user types, which interferes with native text features,
    // eg makes native spellcheck opt out from checking the text node.

    // useLayoutEffect: updating our span before browser paint
    const effectFn = () => {
      // null coalescing text to make sure we're not outputing "null" as a string in the extreme case it is nullish at runtime
      const textWithTrailing = getTextContent();
      const textChanged = previousText !== textWithTrailing;
      previousText = textWithTrailing;

      if (spanRef.value && spanRef.value.textContent !== textWithTrailing) {
        // Preserve the browser-owned text while composing in this leaf. Android
        // buffers input as pending diffs, so its DOM can run ahead of model edits.
        if (IS_COMPOSING.get(editor) && (IS_ANDROID || !textChanged)) {
          const selection = getSelection(
            DOMEditor.findDocumentOrShadowRoot(editor),
          );
          const composingNode = selection?.anchorNode;
          if (composingNode && spanRef.value.contains(composingNode)) {
            return;
          }
        }

        if (
          IS_CHROME &&
          !props.isTrailing &&
          insertAtCaret(editor, spanRef.value, textWithTrailing)
        ) {
          return;
        }

        spanRef.value.textContent = textWithTrailing;
      }

      if (IS_FIREFOX) {
        spanRef.value?.toggleAttribute(
          "data-slate-trailing",
          !!props.isTrailing,
        );
      }

      const textNode = spanRef.value?.firstChild;
      if (
        IS_FIREFOX &&
        props.isTrailing &&
        spanRef.value?.childNodes.length === 1 &&
        textNode?.nodeType === 3
      ) {
        (textNode as globalThis.Text).splitText(props.text.length);
      }
      // intentionally not specifying dependencies, so that this effect runs on every render
      // as this effectively replaces "specifying the text in the virtual DOM under the <span> below" on each render
    };

    onMounted(effectFn);
    onUpdated(effectFn);
    watch(() => [props.text, props.isTrailing], effectFn);
    watch(() => renderProps.renderLeaf, effectFn, { flush: "post" });

    return () =>
      h(
        "span",
        {
          "data-slate-string": true,
          ref: spanRef,
        },
        initialText,
      );
  },
});

const ZeroWidthString = (props: {
  length?: number;
  isMarkPlaceholder?: boolean;
  isLineBreak?: boolean;
}) => {
  // FIXME: Inserting the \uFEFF on iOS breaks capitalization at the start of an
  // empty editor (https://github.com/ianstormtaylor/slate/issues/5199).
  //
  // However, not inserting the \uFEFF on iOS causes the editor to crash when
  // inserting any text using an IME at the start of a block. This appears to
  // be because accepting an IME suggestion when at the start of a block (no
  // preceding \uFEFF) removes one or more DOM elements that `toSlateRange`
  // depends on. (https://github.com/ianstormtaylor/slate/issues/5703)
  const attributes: {
    "data-slate-zero-width": string;
    "data-slate-length": number;
    "data-slate-mark-placeholder"?: boolean;
  } = {
    "data-slate-zero-width": props.isLineBreak ? "n" : "z",
    "data-slate-length": props.length || 0,
  };

  if (props.isMarkPlaceholder) {
    attributes["data-slate-mark-placeholder"] = true;
  }
  return h("span", attributes, ["\uFEFF", props.isLineBreak ? h("br") : null]);
};
