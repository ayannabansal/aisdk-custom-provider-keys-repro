# AI SDK: `customProvider` treats `constructor`, `toString` and similar ids as configured models

`customProvider` checks whether a model id is configured with the `in`
operator, which also matches names inherited from `Object.prototype`. For ids
such as `constructor`, `toString`, `valueOf` or `__proto__`:

- the fallback provider is never asked for the model;
- the call throws `AI_UnsupportedModelVersionError` ("Unsupported model version
  undefined for provider \"undefined\" and model \"undefined\"") where an
  unknown id normally gives `AI_NoSuchModelError`.

`decisionModel` and `extractionModel` in the same file use `Object.hasOwn`
and behave correctly; the other seven model types use `in`.

No network access or API key is needed. The models are the mocks shipped in
`ai/test`.

## Run

```
npm install
node repro.mjs
```

## Output (ai 7.0.188, Node v26.8.2)

```
With a fallback provider:
OK     CONTROL  languageModel("fast")
         expected: returns fast-model
         actual:   returns fast-model
OK     CONTROL  languageModel("other")
         expected: returns fallback:other
         actual:   returns fallback:other
WRONG  BUG      languageModel("constructor")
         expected: returns fallback:constructor
         actual:   throws AI_UnsupportedModelVersionError
WRONG  BUG      languageModel("toString")
         expected: returns fallback:toString
         actual:   throws AI_UnsupportedModelVersionError
WRONG  BUG      languageModel("valueOf")
         expected: returns fallback:valueOf
         actual:   throws AI_UnsupportedModelVersionError
WRONG  BUG      languageModel("__proto__")
         expected: returns fallback:__proto__
         actual:   throws AI_UnsupportedModelVersionError
         fallback provider was asked for: ["other"]

Without a fallback provider:
OK     CONTROL  languageModel("other")
         expected: throws AI_NoSuchModelError
         actual:   throws AI_NoSuchModelError
WRONG  BUG      languageModel("toString")
         expected: throws AI_NoSuchModelError
         actual:   throws AI_UnsupportedModelVersionError
OK     CONTROL  extractionModel("toString") (uses Object.hasOwn)
         expected: throws AI_NoSuchModelError
         actual:   throws AI_NoSuchModelError
```

## Cause

`packages/ai/src/registry/custom-provider.ts`:

```ts
if (languageModels != null && modelId in languageModels) {
  return resolveLanguageModel(languageModels[modelId]);
}
```

The same check is used for embedding, image, transcription, speech, reranking
and video models.

## Possible fix

Use an own-property check, as `decisionModel` and `extractionModel` already do:

```ts
if (languageModels != null && Object.hasOwn(languageModels, modelId)) {
```

With that change applied to all seven lookups in the built package, every row
above prints `OK`.
