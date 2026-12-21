import type { DefaultTreeAdapterMap, Parser as Parse5Parser } from "parse5";

type Parse5HeadModule = {
  Parser: typeof Parse5Parser;
  html: { TAG_ID: { BODY: number; FRAMESET: number } };
};

let cachedCtor: (new () => Parse5Parser<DefaultTreeAdapterMap>) | undefined;

export function headChildNodes(
  parse5: Parse5HeadModule,
  source: string,
): DefaultTreeAdapterMap["childNode"][] {
  if (!cachedCtor) {
    const { BODY, FRAMESET } = parse5.html.TAG_ID;
    cachedCtor = class HeadParser extends parse5.Parser<DefaultTreeAdapterMap> {
      override onItemPush(
        node: DefaultTreeAdapterMap["parentNode"],
        tid: number,
        isTop: boolean,
      ): void {
        super.onItemPush(node, tid, isTop);
        if (tid === BODY || tid === FRAMESET) {
          this.stopped = true;
          this.tokenizer.pause();
        }
      }
    };
  }
  const parser = new cachedCtor();
  parser.tokenizer.write(source, true);
  return parser.headElement?.childNodes ?? [];
}
