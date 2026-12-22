import { DOMEditor } from "slate-vue3/dom";
import { Editor, Node, Operation } from "slate";
import {
  withDOM,
  IS_ANDROID,
  EDITOR_TO_PENDING_SELECTION,
} from "slate-vue3/dom";
import { VueEditor } from "./vue-editor";
import { getChunkTreeForNode } from "../chunking";
import { EDITOR_TO_FLUSH_DEFERRED_DIFFS } from "../hooks/android-input-manager/android-input-manager";

const RERENDERING_OPERATIONS = new Set<Operation["type"]>([
  "insert_node",
  "move_node",
  "remove_node",
  "set_node",
]);

/**
 * `withReact` adds React and DOM specific behaviors to the editor.
 *
 * If you are using TypeScript, you must extend Slate's CustomTypes to use
 * this plugin.
 *
 * See https://docs.slatejs.org/concepts/11-typescript to learn how.
 */
export const withVue = <T extends Editor>(
  editor: T,
  clipboardFormatKey = "x-slate-fragment",
): T & VueEditor => {
  let e = editor as T & VueEditor;

  e = withDOM(e, clipboardFormatKey);

  const { apply, insertText } = e;

  e.getChunkSize = () => null;

  if (IS_ANDROID) {
    e.insertText = (text, options) => {
      // COMPAT: Android devices, specifically Samsung devices, experience cursor jumping.
      // This issue occurs when the ⁠insertText function is called immediately after typing.
      // The problem arises because typing schedules a selection change.
      // However, this selection change is only executed after the ⁠insertText function.
      // As a result, the already obsolete selection is applied, leading to incorrect
      // final cursor position.
      EDITOR_TO_PENDING_SELECTION.delete(e);

      return insertText(text, options);
    };
  }

  // On move_node, if the chunking optimization is enabled for the parent of the
  // node being moved, add the moved node to the movedNodeKeys set of the
  // parent's chunk tree.
  e.apply = (operation) => {
    if (IS_ANDROID && RERENDERING_OPERATIONS.has(operation.type)) {
      EDITOR_TO_FLUSH_DEFERRED_DIFFS.get(e)?.();
    }

    if (operation.type === "move_node") {
      const parent = Node.parent(e, operation.path);
      const chunking = !!e.getChunkSize(parent);

      if (chunking) {
        const node = Node.get(e, operation.path);
        const chunkTree = getChunkTreeForNode(e, parent);
        const key = DOMEditor.findKey(e, node);
        chunkTree.movedNodeKeys.add(key);
      }
    }

    apply(operation);
  };

  return e;
};
