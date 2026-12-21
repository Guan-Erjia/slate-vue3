import { Ancestor, DecoratedRange, Editor, Node, Element } from "slate";
import {
  DOMEditor,
  IS_NODE_MAP_DIRTY,
  isElementDecorationsEqual,
  isTextDecorationsEqual,
  Key,
  NODE_TO_INDEX,
  NODE_TO_PARENT,
} from "slate-vue3/dom";
import { defineComponent, h, renderList, VNode } from "vue";
import { ElementComp } from "../components/element";
import { TextComp } from "../components/text";
import { ChunkTreeComp } from "../components/chunk";
import { useEditor } from "../hooks/use-editor";
import { getChunkTreeForNode } from "../chunking";
import { useRenderProps } from "../render/fn";
import { useDecorationsByChild } from "../hooks/use-decirations-by-child";

/**
 * Children.
 */
export const ChildrenComp = defineComponent({
  name: "slate-children",
  props: ["element", "decorations"],
  setup(props: { element: Ancestor; decorations: DecoratedRange[] }) {
    const editor = useEditor();
    const renderProps = useRenderProps();

    const isBlock =
      Node.isElement(props.element) && !editor.isInline(props.element);

    const chunkSize = Editor.hasInlines(editor, props.element)
      ? null
      : editor.getChunkSize(props.element);

    const decorationsByChild = useDecorationsByChild(props);
    const decorationCache = new WeakMap<
      Key,
      { isText: boolean; decorations: DecoratedRange[] }
    >();

    const stableDecorations = (
      key: Key,
      decorations: DecoratedRange[],
      isText: boolean,
    ) => {
      const previous = decorationCache.get(key);
      const equals = isText
        ? isTextDecorationsEqual
        : isElementDecorationsEqual;
      if (
        previous &&
        previous.isText === isText &&
        equals(previous.decorations, decorations)
      ) {
        return previous.decorations;
      }

      decorationCache.set(key, { isText, decorations });
      return decorations;
    };

    return () => {
      IS_NODE_MAP_DIRTY.set(editor, false);

      const renderElementComponent = (
        n: Element,
        i: number,
        cachedKey?: Key,
      ): VNode => {
        const key = cachedKey ?? DOMEditor.findKey(editor, n);
        return h(ElementComp, {
          decorations: stableDecorations(
            key,
            decorationsByChild.value.decorationsByChild[i],
            false,
          ),
          element: n,
          key: key.id,
        });
      };

      if (isBlock || chunkSize === null) {
        return renderList(props.element.children, (n, i): VNode => {
          // Update the index and parent of each child.
          // PERF: If chunking is enabled, this is done while traversing the chunk tree
          // instead to eliminate unnecessary weak map operations.
          NODE_TO_INDEX.set(n, i);
          NODE_TO_PARENT.set(n, props.element);
          const key = DOMEditor.findKey(editor, n);
          return Node.isText(n)
            ? h(TextComp, {
                text: n,
                key: key.id,
                decorations: stableDecorations(
                  key,
                  decorationsByChild.value.decorationsByChild[i],
                  true,
                ),
                isLast: i === props.element.children.length - 1,
                parent: props.element,
              })
            : h(ElementComp, {
                element: n,
                key: key.id,
                decorations: stableDecorations(
                  key,
                  decorationsByChild.value.decorationsByChild[i],
                  false,
                ),
              });
        });
      }

      const chunkTree = getChunkTreeForNode(editor, props.element, {
        reconcile: {
          chunkSize,
          rerenderChildren: decorationsByChild.value.childrenToRedecorate,
          onInsert: (n, i) => {
            NODE_TO_INDEX.set(n, i);
            NODE_TO_PARENT.set(n, props.element);
          },
          onUpdate: (n, i) => {
            NODE_TO_INDEX.set(n, i);
            NODE_TO_PARENT.set(n, props.element);
          },
          onIndexChange: (n, i) => {
            NODE_TO_INDEX.set(n, i);
          },
        },
      });

      return h(ChunkTreeComp, {
        root: chunkTree,
        ancestor: chunkTree,
        renderElement: renderElementComponent,
        renderChunk: renderProps.renderChunk,
      });
    };
  },
});
