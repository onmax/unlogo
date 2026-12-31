import type { DefaultTreeAdapterMap, Parser as Parse5Parser } from "parse5";

type Parse5HeadModule = {
  Parser: typeof Parse5Parser;
  html: { NS: { HTML: string }; TAG_ID: { BODY: number; FRAMESET: number } };
};

let cachedCtor: (new () => Parse5Parser<DefaultTreeAdapterMap>) | undefined;

export function headChildNodes(
  parse5: Parse5HeadModule,
  source: string,
): DefaultTreeAdapterMap["childNode"][] {
  if (!cachedCtor) {
    const { NS, TAG_ID } = parse5.html;
    cachedCtor = class HeadParser extends parse5.Parser<DefaultTreeAdapterMap> {
      override onItemPush(
        node: DefaultTreeAdapterMap["parentNode"],
        tid: number,
        isTop: boolean,
      ): void {
        super.onItemPush(node, tid, isTop);
        // An SVG or MathML <frameset> in a <template> does not end the head.
        const opensBody = tid === TAG_ID.BODY || tid === TAG_ID.FRAMESET;
        if (opensBody && "namespaceURI" in node && node.namespaceURI === NS.HTML) {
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
