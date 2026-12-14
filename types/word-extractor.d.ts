declare module "word-extractor" {
  interface WordDocument {
    getBody(): string
    getHeaders(): string
    getFooters(): string
  }

  export default class WordExtractor {
    extract(buffer: Buffer | string): Promise<WordDocument>
  }
}
