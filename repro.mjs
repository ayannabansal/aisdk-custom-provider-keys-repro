// customProvider looks model ids up with the `in` operator, so ids that are
// also names on Object.prototype ("constructor", "toString", ...) are treated
// as configured models. The fallback provider is never asked, and the caller
// gets AI_UnsupportedModelVersionError instead of AI_NoSuchModelError.
// No network or API key: the models are the mocks shipped in `ai/test`.
import { customProvider } from 'ai';
import { MockLanguageModelV4, MockEmbeddingModelV4, Experimental_ExtractionMockModelV4 } from 'ai/test';

const askedFallbackFor = [];
const fallbackProvider = {
  specificationVersion: 'v4',
  languageModel: id => {
    askedFallbackFor.push(id);
    return new MockLanguageModelV4({ modelId: `fallback:${id}` });
  },
  embeddingModel: id => new MockEmbeddingModelV4({ modelId: `fallback:${id}` }),
  imageModel: id => {
    throw new Error(`no image model ${id}`);
  },
};

const withFallback = customProvider({
  languageModels: { fast: new MockLanguageModelV4({ modelId: 'fast-model' }) },
  fallbackProvider,
});
const withoutFallback = customProvider({
  languageModels: { fast: new MockLanguageModelV4({ modelId: 'fast-model' }) },
  extractionModels: { x: new Experimental_ExtractionMockModelV4() },
});

function show(label, expected, fn) {
  let actual;
  try {
    actual = `returns ${fn().modelId}`;
  } catch (error) {
    actual = `throws ${error.name}`;
  }
  console.log(`${actual === expected ? 'OK   ' : 'WRONG'}  ${label}`);
  console.log(`         expected: ${expected}`);
  console.log(`         actual:   ${actual}`);
}

console.log('With a fallback provider:');
show('CONTROL  languageModel("fast")', 'returns fast-model', () => withFallback.languageModel('fast'));
show('CONTROL  languageModel("other")', 'returns fallback:other', () => withFallback.languageModel('other'));
for (const id of ['constructor', 'toString', 'valueOf', '__proto__']) {
  show(`BUG      languageModel("${id}")`, `returns fallback:${id}`, () => withFallback.languageModel(id));
}
console.log(`         fallback provider was asked for: ${JSON.stringify(askedFallbackFor)}`);

console.log('\nWithout a fallback provider:');
show('CONTROL  languageModel("other")', 'throws AI_NoSuchModelError', () => withoutFallback.languageModel('other'));
show('BUG      languageModel("toString")', 'throws AI_NoSuchModelError', () => withoutFallback.languageModel('toString'));
show('CONTROL  extractionModel("toString") (uses Object.hasOwn)', 'throws AI_NoSuchModelError', () => withoutFallback.extractionModel('toString'));
