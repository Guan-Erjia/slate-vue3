import { createEditor, Editor } from "slate";
import { VueEditor } from "../plugin/vue-editor";
import { withVue } from "../plugin/with-vue";
import { createVueEditor } from "../utils/createVueEditor";
import { describe, expect, it } from "vitest";

const editor = withVue(createVueEditor());
const editorCheck: Editor & VueEditor = editor;

const withReactPlugin = <T extends Editor>(e: T) => withVue(e);
const pluginEditor = withReactPlugin(createEditor());
const pluginCheck: Editor & VueEditor = pluginEditor;

const baseEditorOnly = (base: Editor) => withVue(base);

describe("withReact types", () => {
  it("returns an editor with ReactEditor behavior", () => {
    expect(typeof editorCheck.getChunkSize).toBe("function");
    expect(typeof pluginCheck.getChunkSize).toBe("function");
    expect(typeof baseEditorOnly).toBe("function");
  });
});
