> Get the current editor selection from the context

```typescript
import { useSlateSelector } from "slate-vue3";

const useSlateSelector<T> = (
  selector: (editor: Editor) => T,
  equalityFn: (a: T | null, b: T) => boolean = refEquality,
  { deferred }: SlateSelectorOptions = {},
): ShallowRef<T>

const state = useSlateSelector();
```

