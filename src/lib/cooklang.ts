export type Ingredient = {
  name: string;
  quantity?: number | string;
  units?: string;
};

type TextItem = { type: 'text'; value: string };
type IngredientItem = {
  type: 'ingredient';
  name: string;
  quantity?: number | string;
  units?: string;
};
type TimerItem = { type: 'timer'; name: string; quantity?: number | string; units?: string };
type CookwareItem = { type: 'cookware'; name: string; quantity?: number | string };

export type Step = (TextItem | IngredientItem | TimerItem | CookwareItem)[];

export type Metadata = Record<string, string>;

function parseAmount(raw: string): { quantity?: number | string; units?: string } {
  const trimmed = raw.trim();
  if (!trimmed) return {};
  const sep = trimmed.indexOf('%');
  if (sep === -1) {
    const num = Number(trimmed);
    return { quantity: Number.isNaN(num) ? trimmed : num };
  }
  const qRaw = trimmed.slice(0, sep).trim();
  const uRaw = trimmed.slice(sep + 1).trim();
  const num = Number(qRaw);
  const quantity = qRaw ? (Number.isNaN(num) ? qRaw : num) : undefined;
  return uRaw ? { quantity, units: uRaw } : { quantity };
}

// Matches (in order):
//   @name{amount}{unit?} — ingredient with braces  (name: any chars except @#~{ and newline)
//   #name{amount}  — cookware with braces
//   ~name{amount}  — timer with braces (name may be empty)
//   @word          — ingredient without braces (Unicode letters/digits, stops at punctuation)
//   #word          — cookware without braces
const TOKEN_RE =
  /(@)([^@#~{\n]+?)\{([^}]*)\}(?:\{(?<ingredientUnits>[^}]*)\})?|(#)([^@#~{\n]+?)\{([^}]*)\}|(~)([^@#~{\n]*?)\{([^}]*)\}|(@)([\p{L}\p{N}_]+)|(#)([\p{L}\p{N}_]+)/gu;

function parseLine(line: string): Step {
  const items: Step = [];
  let lastIndex = 0;
  TOKEN_RE.lastIndex = 0;

  for (const match of line.matchAll(TOKEN_RE)) {
    if (match.index > lastIndex) {
      items.push({ type: 'text', value: line.slice(lastIndex, match.index) });
    }

    if (match[1] !== undefined) {
      // @name{amount}
      items.push({
        type: 'ingredient',
        name: match[2].trim(),
        ...parseAmount(match[3]),
        ...(match.groups?.ingredientUnits !== undefined
          ? { units: match.groups.ingredientUnits.trim() || undefined }
          : {}),
      });
    } else if (match[5] !== undefined) {
      // #name{amount}
      items.push({ type: 'cookware', name: match[6].trim(), ...parseAmount(match[7]) });
    } else if (match[8] !== undefined) {
      // ~name{amount}
      items.push({ type: 'timer', name: match[9].trim(), ...parseAmount(match[10]) });
    } else if (match[11] !== undefined) {
      // @word
      items.push({ type: 'ingredient', name: match[12] });
    } else if (match[13] !== undefined) {
      // #word
      items.push({ type: 'cookware', name: match[14] });
    }

    lastIndex = (match.index ?? 0) + match[0].length;
  }

  if (lastIndex < line.length) {
    items.push({ type: 'text', value: line.slice(lastIndex) });
  }

  return items;
}

export const parseCooklang = (
  body: string
): { ingredients: Ingredient[]; steps: Step[]; metadata: Metadata } => {
  const metadata: Metadata = {};
  const steps: Step[] = [];

  const lines = body.split('\n');
  let start = 0;
  // MicroCMS がリッチテキスト保存時に '--' を em ダッシュ（U+2014）へ自動変換するため、
  // '---' が '—-'（U+2014 + U+002D）として届くケースがある。両方を区切りとして受け付ける。
  const isFrontmatterDelimiter = (line: string) => {
    const t = line.trim();
    return t === '---' || t === '\u2014-';
  };
  if (isFrontmatterDelimiter(lines[0] ?? '')) {
    const end = lines.findIndex((line, i) => i > 0 && isFrontmatterDelimiter(line));
    if (end !== -1) start = end + 1;
  }

  for (const line of lines.slice(start)) {
    const t = line.trim();
    if (!t || t.startsWith('--')) continue;
    if (t.startsWith('>>')) {
      const rest = t.slice(2);
      const sep = rest.indexOf(':');
      if (sep === -1) continue;
      const key = rest.slice(0, sep).trim();
      const value = rest.slice(sep + 1).trim();
      if (key && value) metadata[key] = value;
      continue;
    }
    steps.push(parseLine(t));
  }

  const ingredients: Ingredient[] = steps
    .flat()
    .filter((item): item is IngredientItem => item.type === 'ingredient')
    .map(({ name, quantity, units }) => {
      const ingredient: Ingredient = { name };
      if (quantity !== undefined) ingredient.quantity = quantity;
      if (units !== undefined) ingredient.units = units;
      return ingredient;
    });

  return { ingredients, steps, metadata };
};
