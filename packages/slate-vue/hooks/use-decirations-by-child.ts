import { Ancestor, DecoratedRange } from "slate";
import {
  isElementDecorationsEqual,
  splitDecorationsByChild,
} from "slate-vue3/dom";
import { computed } from "vue";
import { useEditor } from "./use-editor";

export const useDecorationsByChild = (props: {
  element: Ancestor;
  decorations: DecoratedRange[];
}) => {
  const editor = useEditor();

  let cache: {
    empty: boolean;
    byChild: DecoratedRange[][];
  } | null = null;

  return computed(() => {
    const childrenToRedecorate: number[] = [];
    const empty = props.decorations.length === 0;
    // Typing usually leaves the parent undecorated. Reuse its empty lists
    // instead of allocating and comparing a new array for every sibling.
    if (
      empty &&
      cache?.empty &&
      cache.byChild.length === props.element.children.length
    ) {
      return {
        decorationsByChild: cache.byChild,
        childrenToRedecorate,
      };
    }

    const decorationsByChild = splitDecorationsByChild(
      editor,
      props.element,
      props.decorations,
    );
    if (!cache) {
      cache = { empty, byChild: decorationsByChild };
      return { decorationsByChild, childrenToRedecorate };
    }

    // The value we return is a mutable array of `DecoratedRange[]` arrays. This
    // lets us avoid passing an immutable array of decorations for each child into
    // `ChunkTree` using props. Each `DecoratedRange[]` is only updated if the
    // decorations at that index have changed, which speeds up the equality check
    // for the `decorations` prop in the memoized `Element` and `Text` components.
    const mutableDecorationsByChild = cache.byChild;
    cache.empty = empty;

    // Resize the mutable array to match the latest result
    mutableDecorationsByChild.length = decorationsByChild.length;

    for (let i = 0; i < decorationsByChild.length; i++) {
      const decorations = decorationsByChild[i];

      const previousDecorations: DecoratedRange[] | null =
        mutableDecorationsByChild[i] ?? null;

      if (!isElementDecorationsEqual(previousDecorations, decorations)) {
        mutableDecorationsByChild[i] = decorations;
        childrenToRedecorate.push(i);
      }
    }

    return {
      decorationsByChild: mutableDecorationsByChild,
      childrenToRedecorate,
    };
  });
};
