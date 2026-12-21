import { Editor, Node, NodeEntry, Range } from "slate";
import {
  isTextDecorationsEqual,
  isElementDecorationsEqual,
  DOMEditor,
} from "slate-vue3/dom";
import { computed, inject, onBeforeUnmount, watch } from "vue";
import { useEditor } from "./use-editor";
import { SlateRenderProps } from "../render/fn";
import { ElementProps, TextProps } from "../utils/interface";
import { useGenericSelector } from "./use-generic-selector";

export const SLATE_INNER_DECORATE_CONTEXT = "SLATE_INNER_DECORATE_CONTEXT";

export const useDecorations = (props: ElementProps | TextProps) => {
  const editor = useEditor();

  const { decorate, addEventListener } = inject<{
    decorate: (entry: NodeEntry) => Range[];
    addEventListener: (callback: () => void) => () => void;
  }>(SLATE_INNER_DECORATE_CONTEXT, {
    decorate: () => [],
    addEventListener: () => () => {},
  });

  const selector = () => {
    const node = "element" in props ? props.element : props.text;
    const path = DOMEditor.findPath(editor, node);
    const decorations = decorate([node, path]);

    if (Node.isText(node)) {
      const range = Editor.range(editor, path);
      return decorations.flatMap((decoration) => {
        const intersection = Range.intersection(decoration, range);
        return intersection ? [intersection] : [];
      });
    }

    return decorations;
  };

  const equalityFn = Node.isText(
    "element" in props ? props.element : props.text,
  )
    ? isTextDecorationsEqual
    : isElementDecorationsEqual;

  const [decorations, update] = useGenericSelector(selector, equalityFn);
  watch(props, update);

  const unsubscribe = addEventListener(update);
  onBeforeUnmount(() => {
    unsubscribe();
  });

  return computed(() => [...decorations.value, ...props.decorations]);
};

export const useDecorateContext = (props: SlateRenderProps) => {
  const eventListeners = new Set<() => void>();

  let latestDecorate = props.decorate;

  watch(
    () => props.decorate,
    () => {
      latestDecorate = props.decorate;
      eventListeners.forEach((listener) => listener());
    },
  );

  const decorate = (entry: NodeEntry) => latestDecorate(entry);

  const addEventListener = (callback: () => void) => {
    eventListeners.add(callback);

    return () => {
      eventListeners.delete(callback);
    };
  };

  return { decorate, addEventListener };
};
