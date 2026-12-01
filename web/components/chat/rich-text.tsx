import type { ReactNode } from "react";

function inline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s<]+)/g;
  let cursor = 0;
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > cursor) nodes.push(text.slice(cursor, match.index));
    const token = match[0];
    const key = `${keyPrefix}-${index++}`;

    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={key} className="font-semibold">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code key={key} className="rounded bg-muted px-1 py-0.5 font-mono text-xs">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("[")) {
      const link = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (link) {
        nodes.push(
          <a
            key={key}
            href={link[2]}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-2 break-words"
          >
            {link[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(
        <a
          key={key}
          href={token}
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2 break-words"
        >
          {token}
        </a>
      );
    }

    cursor = match.index + token.length;
  }

  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

export function RichText({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  const codeLines: string[] = [];
  let inCode = false;

  lines.forEach((line, index) => {
    if (line.trim().startsWith("```")) {
      if (inCode) {
        blocks.push(
          <pre
            key={`code-${index}`}
            className="overflow-x-auto rounded-xl bg-muted p-3 text-xs leading-relaxed"
          >
            <code>{codeLines.join("\n")}</code>
          </pre>
        );
        codeLines.length = 0;
        inCode = false;
      } else {
        inCode = true;
      }
      return;
    }

    if (inCode) {
      codeLines.push(line);
      return;
    }

    if (!line.trim()) {
      blocks.push(<div key={`space-${index}`} className="h-1" />);
      return;
    }

    const heading = line.match(/^\s{0,3}#{1,6}\s+(.*)$/);
    if (heading) {
      blocks.push(
        <p key={`heading-${index}`} className="font-semibold">
          {inline(heading[1] ?? "", `heading-${index}`)}
        </p>
      );
      return;
    }

    if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
      blocks.push(<hr key={`rule-${index}`} className="my-2 border-border" />);
      return;
    }

    const quote = line.match(/^\s*>\s?(.*)$/);
    if (quote) {
      blocks.push(
        <blockquote
          key={`quote-${index}`}
          className="border-l-2 border-border pl-3 text-muted-foreground"
        >
          {inline(quote[1] ?? "", `quote-${index}`)}
        </blockquote>
      );
      return;
    }

    const bullet = line.match(/^(\s*)[-*+]\s+(.*)$/);
    if (bullet) {
      blocks.push(
        <p key={`bullet-${index}`} className="pl-1">
          <span className="mr-2 text-muted-foreground">•</span>
          {inline(bullet[2] ?? "", `bullet-${index}`)}
        </p>
      );
      return;
    }

    const numbered = line.match(/^(\s*)(\d+)[.)]\s+(.*)$/);
    if (numbered) {
      blocks.push(
        <p key={`number-${index}`} className="pl-1">
          <span className="mr-2 text-muted-foreground">{numbered[2]}.</span>
          {inline(numbered[3] ?? "", `number-${index}`)}
        </p>
      );
      return;
    }

    const table = line.match(/^\s*\|(.+)\|\s*$/);
    if (table) {
      const cells = (table[1] ?? "")
        .split("|")
        .map((cell) => cell.trim())
        .filter((cell) => cell && !/^:?-{2,}:?$/.test(cell));
      if (cells.length) {
        blocks.push(
          <p key={`table-${index}`}>{inline(cells.join(" · "), `table-${index}`)}</p>
        );
        return;
      }
    }

    blocks.push(
      <p key={`line-${index}`} className="min-w-0">
        {inline(line, `line-${index}`)}
      </p>
    );
  });

  if (inCode && codeLines.length) {
    blocks.push(
      <pre key="code-open" className="overflow-x-auto rounded-xl bg-muted p-3 text-xs leading-relaxed">
        <code>{codeLines.join("\n")}</code>
      </pre>
    );
  }

  return <div className="space-y-1.5 break-words">{blocks}</div>;
}
