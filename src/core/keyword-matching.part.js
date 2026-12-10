  // ── 关键词匹配 / 高亮 ─────────────────────────────────────────────
  function bumpKeywordCache() {
    matchCacheVersion++;
    matchCache = new Map();
  }

  function buildHaystack(post) {
    return [
      post.displayName || '',
      post.username || '',
      post.text || '',
      post.sourceLabel || '',
      ...(post.sourceHistory || []),
    ].join('\n');
  }

  function readRegexQuantifier(source, index) {
    const ch = source[index];
    if (ch === '*') return { end: index, min: 0, max: Infinity, unbounded: true, unsafe: false };
    if (ch === '+') return { end: index, min: 1, max: Infinity, unbounded: true, unsafe: false };
    if (ch === '?') return { end: index, min: 0, max: 1, unbounded: false, unsafe: false };
    if (ch !== '{') return null;
    const match = source.slice(index).match(/^\{(\d+)(?:,(\d*))?\}/);
    if (!match) return null;
    const min = Number(match[1]);
    const hasComma = match[2] !== undefined;
    const max = !hasComma ? min : (match[2] === '' ? Infinity : Number(match[2]));
    return {
      end: index + match[0].length - 1,
      min,
      max,
      unbounded: max === Infinity,
      unsafe: min > MAX_REGEX_BOUNDED_REPETITION
        || (Number.isFinite(max) && max > MAX_REGEX_BOUNDED_REPETITION),
    };
  }

  function literalMatchesRegexCategory(value, category) {
    if (category === 'digit') return /^[0-9]$/.test(value);
    if (category === 'word') return /^[A-Za-z0-9_]$/.test(value);
    if (category === 'space') return /^\s$/.test(value);
    if (category === 'not-digit') return !/^[0-9]$/.test(value);
    if (category === 'not-word') return !/^[A-Za-z0-9_]$/.test(value);
    if (category === 'not-space') return !/^\s$/.test(value);
    return true;
  }

  function simplePositiveRegexClassMatcher(atom) {
    if (!atom || atom.kind !== 'class' || !/^\[(?!\^)/.test(atom.value)) return null;
    if ([...atom.value].some((ch) => ch.charCodeAt(0) > 0x7F) || /\\[pPxXuU]/.test(atom.value)) return null;
    try { return new RegExp(`^(?:${atom.value})$`, 'i'); } catch (err) { return null; }
  }

  function regexAtomsDefinitelyDisjoint(left, right) {
    if (!left || !right) return false;
    if (left.kind === 'literal' && right.kind === 'literal') return left.value.toLowerCase() !== right.value.toLowerCase();
    if (left.kind === 'literal' && right.kind === 'category') {
      return !literalMatchesRegexCategory(left.value, right.value);
    }
    if (left.kind === 'category' && right.kind === 'literal') {
      return !literalMatchesRegexCategory(right.value, left.value);
    }
    if (left.kind === 'class' && right.kind === 'class') {
      const leftMatcher = simplePositiveRegexClassMatcher(left);
      const rightMatcher = simplePositiveRegexClassMatcher(right);
      if (leftMatcher && rightMatcher) {
        for (let code = 0; code <= 0x7F; code++) {
          const value = String.fromCharCode(code);
          if (leftMatcher.test(value) && rightMatcher.test(value)) return false;
        }
        return true;
      }
    }
    if (left.kind !== 'category' || right.kind !== 'category') return false;
    const pair = `${left.value}|${right.value}`;
    return new Set([
      'digit|space', 'space|digit', 'digit|not-digit', 'not-digit|digit',
      'word|space', 'space|word', 'word|not-word', 'not-word|word',
      'space|not-space', 'not-space|space',
    ]).has(pair);
  }

  // 同层的可重叠可变量词同样会产生多项式/指数级回溯，例如 a*a*a*b 或 a?a?a?b。
  // 旧检查只防住 (a+)+ 一类嵌套结构，这里额外追踪可能消费同一字符的量词链。
  function hasRiskyAdjacentRegexQuantifiers(source) {
    const contexts = [{ variableAtoms: [], inheritedAtoms: [], branchAtoms: [], groupStart: -1 }];
    const currentContext = () => contexts[contexts.length - 1];
    let inClass = false;
    let classStart = -1;
    let escapedInClass = false;

    for (let i = 0; i < source.length; i++) {
      const ch = source[i];
      let atom = null;

      if (inClass) {
        if (escapedInClass) { escapedInClass = false; continue; }
        if (ch === '\\') { escapedInClass = true; continue; }
        if (ch !== ']') continue;
        inClass = false;
        atom = { kind: 'class', value: source.slice(classStart, i + 1) };
      } else if (ch === '[') {
        inClass = true;
        classStart = i;
        continue;
      } else if (ch === '\\') {
        if (i + 1 >= source.length) return true;
        const escaped = source[++i];
        if (escaped === 'b' || escaped === 'B') continue;
        if ('dDwWsS'.includes(escaped)) {
          const names = { d: 'digit', D: 'not-digit', w: 'word', W: 'not-word', s: 'space', S: 'not-space' };
          atom = { kind: 'category', value: names[escaped] };
        } else if ((escaped === 'p' || escaped === 'P') && source[i + 1] === '{') {
          const end = source.indexOf('}', i + 2);
          if (end < 0) return true;
          atom = { kind: 'class', value: source.slice(i - 1, end + 1) };
          i = end;
        } else if (escaped === 'x' && /^[0-9a-f]{2}/i.test(source.slice(i + 1, i + 3))) {
          atom = { kind: 'escape', value: source.slice(i - 1, i + 3) };
          i += 2;
        } else if (escaped === 'u' && /^[0-9a-f]{4}/i.test(source.slice(i + 1, i + 5))) {
          atom = { kind: 'escape', value: source.slice(i - 1, i + 5) };
          i += 4;
        } else if (escaped === 'c' && /^[a-z]$/i.test(source[i + 1] || '')) {
          atom = { kind: 'escape', value: source.slice(i - 1, i + 2) };
          i++;
        } else {
          atom = { kind: 'literal', value: escaped };
        }
      } else if (ch === '(') {
        const inheritedAtoms = [...currentContext().variableAtoms];
        const prefix = source.slice(i + 1).match(/^\?(?::|=|!|<=|<!|<[A-Za-z_$][\w$]*>)/)?.[0] || '';
        if (source[i + 1] === '?' && !prefix) return true;
        contexts.push({
          variableAtoms: [...inheritedAtoms], inheritedAtoms, branchAtoms: [], groupStart: i,
          zeroWidth: /^\?(?:[=!]|<[=!])/.test(prefix),
        });
        i += prefix.length;
        continue;
      } else if (ch === ')') {
        if (contexts.length <= 1) continue;
        const closed = contexts.pop();
        const quantified = readRegexQuantifier(source, i + 1);
        currentContext().variableAtoms = [...new Set([
          ...(quantified || closed.zeroWidth ? closed.inheritedAtoms : []),
          ...closed.branchAtoms, ...closed.variableAtoms,
        ])];
        atom = { kind: 'group', value: source.slice(closed.groupStart, i + 1) };
      } else if (ch === '|') {
        const context = currentContext();
        context.branchAtoms.push(...context.variableAtoms);
        context.variableAtoms = [...context.inheritedAtoms];
        continue;
      } else if (ch === '^' || ch === '$') {
        continue;
      } else if (ch === '.') {
        atom = { kind: 'any', value: '.' };
      } else if (ch === '*' || ch === '+' || ch === '?' || ch === '{') {
        // 孤立量词交给 RegExp 构造器判为无效；这里不把它误当作分隔字符。
        continue;
      } else {
        atom = { kind: 'literal', value: ch };
      }

      if (!atom) continue;
      const quantifier = readRegexQuantifier(source, i + 1);
      if (!quantifier) {
        // 只有明确不可能被此前可变量词消费的必选字符，才能构成回溯分隔符。
        currentContext().variableAtoms = currentContext().variableAtoms
          .filter((previous) => !regexAtomsDefinitelyDisjoint(previous, atom));
        continue;
      }
      if (quantifier.unsafe) return true;
      const context = currentContext();
      const isVariable = quantifier.min !== quantifier.max;
      if (isVariable && context.variableAtoms.some((previous) => !regexAtomsDefinitelyDisjoint(previous, atom))) {
        return true;
      }
      if (quantifier.min > 0) {
        context.variableAtoms = context.variableAtoms
          .filter((previous) => !regexAtomsDefinitelyDisjoint(previous, atom));
      }
      if (isVariable) context.variableAtoms.push(atom);
      i = quantifier.end;
      if (source[i + 1] === '?') i++;
    }
    return false;
  }

  // 拒绝常见灾难性回溯结构：过长表达式、反向引用，以及带重复/分支的分组再次重复。
  // JavaScript 正则没有原生超时，因此这里采用保守白名单式检查，并同时限制待匹配文本长度。
  function isSafeRegexSource(src) {
    const text = String(src || '');
    if (!text || text.length > MAX_REGEX_SOURCE_LENGTH) return false;
    if (/\\(?:[1-9][0-9]*|0[0-9]|k<)/.test(text)) return false;
    if (hasRiskyAdjacentRegexQuantifiers(text)) return false;

    const stack = [{ hasRepeat: false, hasAlternation: false }];
    let escaped = false;
    let inClass = false;
    const quantifierAt = (index) => {
      const ch = text[index];
      if (ch === '*' || ch === '+' || ch === '?') return true;
      if (ch !== '{') return false;
      return /^\{\d+(?:,\d*)?\}/.test(text.slice(index));
    };

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (escaped) { escaped = false; continue; }
      if (ch === '\\') { escaped = true; continue; }
      if (inClass) { if (ch === ']') inClass = false; continue; }
      if (ch === '[') { inClass = true; continue; }
      if (ch === '(') { stack.push({ hasRepeat: false, hasAlternation: false }); continue; }
      if (ch === '|') { stack[stack.length - 1].hasAlternation = true; continue; }
      if (ch === ')' && stack.length > 1) {
        const group = stack.pop();
        const repeated = quantifierAt(i + 1);
        if (repeated && (group.hasRepeat || group.hasAlternation)) return false;
        // 中间的普通分组不能隐藏内部重复/分支，否则 ((a+))+$ 会绕过检查。
        const parent = stack[stack.length - 1];
        parent.hasRepeat ||= repeated || group.hasRepeat;
        parent.hasAlternation ||= group.hasAlternation;
        continue;
      }
      // (?:...)、(?=...)、(?!...)、(?<=...)、(?<!...) 中开头的 ? 不是量词。
      if (ch === '?' && text[i - 1] === '(') continue;
      if (quantifierAt(i)) stack[stack.length - 1].hasRepeat = true;
    }
    if (stack.length !== 1 || inClass || escaped) return false;
    try {
      new RegExp(text);
      return true;
    } catch {
      return false;
    }
  }

  function safeRegex(src, flags) {
    if (!isSafeRegexSource(src)) return null;
    try { return new RegExp(src, flags); } catch { return null; }
  }

  // 用 /表达式/ 明确声明正则；未包裹的标签始终按普通文字匹配。
  function getDelimitedRegexSource(value) {
    const text = String(value || '').trim();
    return text.length >= 3 && text.startsWith('/') && text.endsWith('/') ? text.slice(1, -1) : null;
  }

  function isSafeKeywordRule(value) {
    const source = getDelimitedRegexSource(value);
    return source === null || isSafeRegexSource(source);
  }

  const keywordRuleCache = new Map();

  function getCompiledKeywordRule(rule) {
    const key = String(rule || '');
    const cached = keywordRuleCache.get(key);
    if (cached) return cached;
    const source = getDelimitedRegexSource(key);
    const compiled = source === null
      ? { literal: key.toLowerCase(), regex: null }
      : { literal: null, regex: safeRegex(source, 'i') };
    keywordRuleCache.set(key, compiled);
    // 设置允许关键词与排除词各 50 条；额外留出编辑余量，同时限制旧规则驻留。
    if (keywordRuleCache.size > 200) keywordRuleCache.delete(keywordRuleCache.keys().next().value);
    return compiled;
  }

  function keywordRuleMatches(rule, haystack, lowerHaystack) {
    const compiled = getCompiledKeywordRule(rule);
    return compiled.literal !== null
      ? lowerHaystack.includes(compiled.literal)
      : !!(compiled.regex && compiled.regex.test(haystack));
  }

  function computeMatchedKeywords(post) {
    const cached = matchCache.get(post.id);
    if (cached && cached.v === matchCacheVersion) return cached.matched;

    const keywords = state.settings.keywords || [];
    const mode = state.settings.keywordMode === 'and' ? 'and' : 'plain';
    let matched = [];

    if (keywords.length) {
      const haystack = buildHaystack(post).slice(0, MAX_REGEX_HAYSTACK_LENGTH);
      const lower = haystack.toLowerCase();
      if (mode === 'and') {
        const all = keywords.every((kw) => keywordRuleMatches(kw, haystack, lower));
        matched = all ? [...keywords] : [];
      } else {
        matched = keywords.filter((kw) => keywordRuleMatches(kw, haystack, lower));
      }
    }
    matchCache.set(post.id, { v: matchCacheVersion, matched });
    return matched;
  }

  function matchesExclude(post) {
    const ex = state.settings.excludeKeywords || [];
    if (!ex.length) return false;
    const haystack = buildHaystack(post).slice(0, MAX_REGEX_HAYSTACK_LENGTH);
    const lower = haystack.toLowerCase();
    return ex.some((kw) => keywordRuleMatches(kw, haystack, lower));
  }

  // 在“原始文本”上定位匹配区间再分段转义，修复关键词含特殊字符时高亮失效
  const highlightRegexCache = new Map();
  function getHighlightRegex(matchedKeywords) {
    const key = JSON.stringify(matchedKeywords);
    if (highlightRegexCache.has(key)) return highlightRegexCache.get(key);
    const parts = uniqueStrings(matchedKeywords).filter(Boolean)
      .sort((a, b) => b.length - a.length)
      .map((rule) => getDelimitedRegexSource(rule) ?? escapeRegExp(rule))
      .filter((source) => safeRegex(source, ''));
    const combined = parts.length ? safeRegex(`(${parts.join('|')})`, 'gi') : null;
    highlightRegexCache.set(key, combined);
    if (highlightRegexCache.size > 200) highlightRegexCache.delete(highlightRegexCache.keys().next().value);
    return combined;
  }
  function highlightText(rawText, matchedKeywords) {
    const text = rawText || '';
    if (!matchedKeywords || !matchedKeywords.length) return escapeHtml(text).replace(/\n/g, '<br>');
    const combined = getHighlightRegex(matchedKeywords);
    if (!combined) return escapeHtml(text).replace(/\n/g, '<br>');

    let out = '';
    let lastIndex = 0;
    let m;
    combined.lastIndex = 0;
    while ((m = combined.exec(text)) !== null) {
      if (m[0].length === 0) { combined.lastIndex++; continue; }
      out += escapeHtml(text.slice(lastIndex, m.index));
      out += `<mark class="BetterX-hl">${escapeHtml(m[0])}</mark>`;
      lastIndex = m.index + m[0].length;
    }
    out += escapeHtml(text.slice(lastIndex));
    return out.replace(/\n/g, '<br>');
  }
