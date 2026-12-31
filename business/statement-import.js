(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.StatementImport = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10 MB per PDF
  const PDFJS_VERSION = '4.10.38';
  const PDFJS_MODULE_URL = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@' + PDFJS_VERSION + '/build/pdf.min.mjs';
  const PDFJS_WORKER_URL = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@' + PDFJS_VERSION + '/build/pdf.worker.min.mjs';

  const MONTHS = {
    jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3,
    apr: 4, april: 4, may: 5, jun: 6, june: 6,
    jul: 7, july: 7, aug: 8, august: 8, sep: 9, sept: 9, september: 9,
    oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12,
  };

  function pad2(n) { return String(n).padStart(2, '0'); }

  function isValidISODate(iso) {
    if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }

  function makeDate(year, month, day) {
    if (!year || !month || !day) return null;
    const y = year < 100 ? 2000 + year : year;
    const iso = y + '-' + pad2(month) + '-' + pad2(day);
    return isValidISODate(iso) ? iso : null;
  }

  function parseNamedDate(str) {
    const m = String(str || '').trim().match(/^([A-Za-z]+)\.?\s+(\d{1,2}),?\s+(\d{4})$/);
    if (!m) return null;
    const mon = MONTHS[m[1].toLowerCase()];
    return mon ? makeDate(Number(m[3]), mon, Number(m[2])) : null;
  }

  function parseNumericDate(str) {
    const m = String(str || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);
    if (!m) return null;
    return makeDate(Number(m[3]), Number(m[1]), Number(m[2]));
  }

  function parseFullDate(str) {
    return parseNamedDate(str) || parseNumericDate(str);
  }

  function inferYearForMonthDay(month, day, period) {
    const start = period?.start;
    const end = period?.end;
    if (start && end && isValidISODate(start) && isValidISODate(end)) {
      const startY = Number(start.slice(0, 4));
      const endY = Number(end.slice(0, 4));
      if (startY === endY) return makeDate(endY, month, day);
      // Statement spans Dec -> Jan (e.g. 2025-12-15 to 2026-01-14)
      const startM = Number(start.slice(5, 7));
      const y = month >= startM ? startY : endY;
      return makeDate(y, month, day);
    }
    const fallbackYear = end ? Number(end.slice(0, 4)) : new Date().getFullYear();
    return makeDate(fallbackYear, month, day);
  }

  function parseAmountCents(raw) {
    if (typeof raw !== 'string') return null;
    let s = raw.trim();
    if (!s) return null;
    let neg = false;
    let explicitSign = false;
    if (/^\(.*\)$/.test(s)) { neg = true; explicitSign = true; s = s.slice(1, -1).trim(); }
    if (s.endsWith('-')) { neg = true; explicitSign = true; s = s.slice(0, -1).trim(); }
    else if (s.endsWith('+')) { explicitSign = true; s = s.slice(0, -1).trim(); }
    if (/DR/i.test(s)) { neg = true; explicitSign = true; s = s.replace(/DR/gi, '').trim(); }
    else if (/CR/i.test(s)) { neg = false; explicitSign = true; s = s.replace(/CR/gi, '').trim(); }
    if (s.startsWith('-')) { neg = true; explicitSign = true; s = s.slice(1).trim(); }
    else if (s.startsWith('+')) { neg = false; explicitSign = true; s = s.slice(1).trim(); }
    s = s.replace(/^\$/, '').trim();
    if (s.startsWith('-')) { neg = true; explicitSign = true; s = s.slice(1).trim(); }
    else if (s.startsWith('+')) { neg = false; explicitSign = true; s = s.slice(1).trim(); }
    if (!/^\d{1,3}(?:,\d{3})*\.\d{2}$|^\d+\.\d{2}$/.test(s)) return null;
    const val = Math.round(Number(s.replace(/,/g, '')) * 100);
    if (!Number.isSafeInteger(val)) return null;
    return { cents: neg ? -val : val, explicitSign };
  }

  function cleanDesc(s) {
    return String(s || '').replace(/[\u0000-\u001F\u007F]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
  }

  function extractPurchaseDate(description, postedDate, period) {
    const text = String(description || '');
    // BofA CHECKCARD 0115 ... or PURCHASE 0115 ...
    let m = text.match(/\b(?:CHECKCARD|PURCHASE|DEBIT\s+CARD\s+PURCHASE)\s+(\d{2})(\d{2})\b/i);
    if (m) {
      const cand = inferYearForMonthDay(Number(m[1]), Number(m[2]), period);
      if (cand && cand <= postedDate) return cand;
    }
    // Embedded MM/DD or MM/DD/YY(YY) with purchase cue
    m = text.match(/\b(?:PURCHASE|AUTHORIZED\s+ON|CARD\s+PURCHASE|POS\s+DEBIT)\s+(?:ON\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?\b/i);
    if (m) {
      const cand = m[3]
        ? makeDate(Number(m[3]), Number(m[1]), Number(m[2]))
        : inferYearForMonthDay(Number(m[1]), Number(m[2]), period);
      if (cand && cand <= postedDate) return cand;
    }
    return null;
  }

  function extractCheckNumber(description) {
    const m = String(description || '').match(/\bCHECK\s*(?:#|NO\.?|NUMBER)?\s*(\d{2,8})\b/i);
    return m ? m[1] : '';
  }

  // Reconstruct readable lines from pdf.js positioned text items [{ str, x, y }]
  function itemsToLines(items) {
    if (!Array.isArray(items) || !items.length) return [];
    const cleaned = items
      .filter(it => it && typeof it.str === 'string' && it.str.trim() !== '')
      .map(it => ({
        str: it.str,
        x: typeof it.x === 'number' ? it.x : (Array.isArray(it.transform) ? it.transform[4] : 0),
        y: typeof it.y === 'number' ? it.y : (Array.isArray(it.transform) ? it.transform[5] : 0),
        w: typeof it.width === 'number' ? it.width : 0,
      }));
    if (!cleaned.length) return [];

    // Sort top-to-bottom (higher y first in PDF coordinate space), then left-to-right
    cleaned.sort((a, b) => (Math.abs(b.y - a.y) > 3 ? b.y - a.y : a.x - b.x));

    const groups = [];
    for (const item of cleaned) {
      const last = groups[groups.length - 1];
      if (last && Math.abs(last.y - item.y) <= 3) {
        last.items.push(item);
      } else {
        groups.push({ y: item.y, items: [item] });
      }
    }

    return groups.map(g => {
      g.items.sort((a, b) => a.x - b.x);
      let line = '';
      let prevEnd = null;
      for (const it of g.items) {
        if (prevEnd !== null) {
          const gap = it.x - prevEnd;
          if (gap > 16) line += '   ';
          else if (gap > 2.5 && !line.endsWith(' ') && !it.str.startsWith(' ')) line += ' ';
        }
        line += it.str;
        prevEnd = it.x + (it.w || it.str.length * 4.5);
      }
      return line.trim();
    }).filter(Boolean);
  }

  function normalizePages(pages) {
    if (!Array.isArray(pages)) return [];
    const lines = [];
    for (const page of pages) {
      if (typeof page === 'string') {
        for (const l of page.split(/\r?\n/)) {
          const t = l.trim();
          if (t) lines.push(t);
        }
      } else if (Array.isArray(page)) {
        if (page.length && typeof page[0] === 'string') {
          for (const l of page) {
            const t = String(l || '').trim();
            if (t) lines.push(t);
          }
        } else {
          for (const l of itemsToLines(page)) lines.push(l);
        }
      }
    }
    return lines;
  }

  function detectBankFormat(lines) {
    const joined = lines.slice(0, 120).join('\n');
    if (/bank\s+of\s+america|bankofamerica\.com|deposits\s+and\s+other\s+additions|withdrawals\s+and\s+other\s+subtractions/i.test(joined)) {
      return 'bofa';
    }
    if (/capital\s+one|capitalone\.com|360\s+(?:checking|performance|business)/i.test(joined)) {
      return 'capital-one';
    }
    return 'generic';
  }

  function extractAccountLast4(lines) {
    const head = lines.slice(0, 80);
    for (const line of head) {
      // Never store or return more than the last 4 digits
      let m = line.match(/(?:account\s*(?:number|#|no\.?)?|acct\s*(?:#|no\.?)?)\s*[:#]?\s*([X*•.\-\d\s]{4,32})/i);
      if (m) {
        const digits = m[1].replace(/\D/g, '');
        if (digits.length >= 4) return digits.slice(-4);
      }
      m = line.match(/(?:ending\s+in|account\s+ending)\s*[:#]?\s*(\d{4})\b/i);
      if (m) return m[1];
      m = line.match(/(?:\*{3,}|X{3,}|\.\.\.)\s*(\d{4})\b/);
      if (m) return m[1];
    }
    return '';
  }

  function extractStatementPeriod(lines) {
    const head = lines.slice(0, 80).join('  ');
    // Named month range: "January 1, 2026 to January 31, 2026" or "Dec 15, 2025 - Jan 14, 2026"
    const namedRe = /([A-Za-z]+\.?\s+\d{1,2},?\s+\d{4})\s*(?:to|through|thru|-|–|—)\s*([A-Za-z]+\.?\s+\d{1,2},?\s+\d{4})/i;
    let m = head.match(namedRe);
    if (m) {
      const start = parseNamedDate(m[1]);
      const end = parseNamedDate(m[2]);
      if (start && end && start <= end) return { start, end };
    }
    // Numeric range: "01/01/2026 - 01/31/2026" or "12/15/25 to 01/14/26"
    const numRe = /(\d{1,2}\/\d{1,2}\/(?:\d{2}|\d{4}))\s*(?:to|through|thru|-|–|—)\s*(\d{1,2}\/\d{1,2}\/(?:\d{2}|\d{4}))/i;
    m = head.match(numRe);
    if (m) {
      const start = parseNumericDate(m[1]);
      const end = parseNumericDate(m[2]);
      if (start && end && start <= end) return { start, end };
    }
    return null;
  }

  function extractBalances(lines) {
    let openingBalanceCents = null;
    let closingBalanceCents = null;
    const moneyRe = /([+-]?\(?\$?\d{1,3}(?:,\d{3})*\.\d{2}\)?[+-]?)/g;
    for (const line of lines) {
      if (openingBalanceCents === null && /\b(?:beginning|opening|previous)\s+balance\b/i.test(line)) {
        const matches = [...line.matchAll(moneyRe)];
        if (matches.length) {
          const parsed = parseAmountCents(matches[matches.length - 1][1]);
          if (parsed) openingBalanceCents = parsed.cents;
        }
      }
      if (closingBalanceCents === null && /\b(?:ending|closing|new)\s+balance\b/i.test(line)) {
        const matches = [...line.matchAll(moneyRe)];
        if (matches.length) {
          const parsed = parseAmountCents(matches[matches.length - 1][1]);
          if (parsed) closingBalanceCents = parsed.cents;
        }
      }
    }
    return { openingBalanceCents, closingBalanceCents };
  }

  const NOISE_LINE_RE = /^(?:page\s+\d+\s+of\s+\d+|continued\s+on\s+(?:the\s+)?next\s+page|this\s+page\s+intentionally|bank\s+of\s+america|capital\s+one|customer\s+service|important\s+information|how\s+to\s+avoid|braille|member\s+fdic|date\s+description\b|date\s+check\s*#|account\s+summary|daily\s+ledger\s+balances?|total\s+(?:deposits|withdrawals|checks|service\s+fees|other\s+subtractions|atm|additions|subtractions|debits|credits)|#\s+of\s+(?:deposits|withdrawals|checks))/i;

  function isNoiseLine(line) {
    return !line || NOISE_LINE_RE.test(line.trim());
  }

  function parseLeadingDate(line, period) {
    // MM/DD/YYYY or MM/DD/YY
    let m = line.match(/^(\d{1,2}\/\d{1,2}\/(?:\d{2}|\d{4}))\s+(.*)$/);
    if (m) {
      const d = parseNumericDate(m[1]);
      if (d) return { date: d, rest: m[2].trim() };
    }
    // MM/DD (no year)
    m = line.match(/^(\d{1,2})\/(\d{1,2})\s+(.*)$/);
    if (m) {
      const d = inferYearForMonthDay(Number(m[1]), Number(m[2]), period);
      if (d) return { date: d, rest: m[3].trim() };
    }
    // Mon DD (e.g. "Jan 15" or "Jan. 15, 2026")
    m = line.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?\s+(.*)$/);
    if (m && MONTHS[m[1].toLowerCase()]) {
      const mon = MONTHS[m[1].toLowerCase()];
      const d = m[3] ? makeDate(Number(m[3]), mon, Number(m[2])) : inferYearForMonthDay(mon, Number(m[2]), period);
      if (d) return { date: d, rest: m[4].trim() };
    }
    return null;
  }

  function splitTrailingAmounts(rest) {
    // Match 1 or 2 trailing currency tokens (amount, or amount + running balance)
    const tokenRe = /(?:^|\s)([+-]?\(?\$?\d{1,3}(?:,\d{3})*\.\d{2}\)?(?:\s*(?:CR|DR))?[+-]?)$/i;
    const amounts = [];
    let desc = rest.trim();
    for (let i = 0; i < 2; i++) {
      const m = desc.match(tokenRe);
      if (!m) break;
      const parsed = parseAmountCents(m[1]);
      if (!parsed) break;
      amounts.unshift({ raw: m[1].trim(), ...parsed });
      desc = desc.slice(0, m.index).trim();
    }
    return { desc, amounts };
  }

  // Bank of America explicit parser
  function parseBofa(lines, period) {
    let section = null; // 'deposit' | 'withdrawal' | 'checks' | 'ignore'
    const rows = [];
    let active = null;

    const flush = () => {
      if (active && active.description && active.amountCents !== 0) {
        const auth = active.amountCents < 0 ? extractPurchaseDate(active.description, active.date, period) : null;
        rows.push({
          date: active.date,
          ...(auth ? { authorizedDate: auth } : {}),
          description: cleanDesc(active.description),
          amountCents: active.amountCents,
          ...(active.checkNumber ? { checkNumber: active.checkNumber } : {}),
        });
      }
      active = null;
    };

    for (const line of lines) {
      const lower = line.toLowerCase();
      if (/^deposits\s+and\s+other\s+(?:additions|credits)/i.test(line)) { flush(); section = 'deposit'; continue; }
      if (/^(?:withdrawals\s+and\s+other\s+subtractions|atm\s+and\s+debit\s+card\s+subtractions|other\s+subtractions|service\s+fees)/i.test(line)) { flush(); section = 'withdrawal'; continue; }
      if (/^checks\b/i.test(line) && !/total\s+checks/i.test(lower)) { flush(); section = 'checks'; continue; }
      if (/^(?:account\s+summary|daily\s+ledger\s+balances?|summary\s+of\s+checks|important\s+information)/i.test(line)) { flush(); section = 'ignore'; continue; }
      if (/^total\s+/i.test(line)) { flush(); continue; }
      if (!section || section === 'ignore' || isNoiseLine(line)) continue;

      if (section === 'checks') {
        flush();
        // BofA Checks table can have 1 or 2 check entries per line: "01/15/26 1042* -250.00  01/18/26 1043 -120.00"
        const checkRe = /(\d{1,2}\/\d{1,2}(?:\/(?:\d{2}|\d{4}))?)\s+(\d{2,8})\*?\s+([+-]?\(?\$?\d{1,3}(?:,\d{3})*\.\d{2}\)?)/g;
        let cm;
        while ((cm = checkRe.exec(line)) !== null) {
          const dt = cm[1].split('/').length === 3
            ? parseNumericDate(cm[1])
            : inferYearForMonthDay(Number(cm[1].split('/')[0]), Number(cm[1].split('/')[1]), period);
          const amt = parseAmountCents(cm[3]);
          if (dt && amt && amt.cents !== 0) {
            rows.push({
              date: dt,
              description: 'Check #' + cm[2],
              amountCents: -Math.abs(amt.cents),
              checkNumber: cm[2],
            });
          }
        }
        continue;
      }

      const dated = parseLeadingDate(line, period);
      if (dated) {
        flush();
        const { desc, amounts } = splitTrailingAmounts(dated.rest);
        if (amounts.length >= 1) {
          const amt = amounts[0];
          const signedCents = section === 'deposit'
            ? (amt.explicitSign ? amt.cents : Math.abs(amt.cents))
            : (amt.explicitSign ? amt.cents : -Math.abs(amt.cents));
          const checkNum = extractCheckNumber(desc);
          active = { date: dated.date, description: desc, amountCents: signedCents, checkNumber: checkNum };
        }
      } else if (active) {
        // Multi-line continuation description
        if (!/^\d{1,2}\/\d{1,2}/.test(line) && !/^continued\b/i.test(line)) {
          active.description = cleanDesc(active.description + ' ' + line);
          if (!active.checkNumber) active.checkNumber = extractCheckNumber(active.description);
        }
      }
    }
    flush();
    return rows;
  }

  // Capital One explicit parser (handles single signed Amount + Balance, or Debit/Credit + Balance)
  function parseCapitalOne(lines, period, openingBalanceCents) {
    let section = null; // null | 'deposit' | 'withdrawal' | 'transactions' | 'ignore'
    let prevBalance = openingBalanceCents;
    const rows = [];
    let active = null;

    const flush = () => {
      if (active && active.description && active.amountCents !== 0) {
        const auth = active.amountCents < 0 ? extractPurchaseDate(active.description, active.date, period) : null;
        rows.push({
          date: active.date,
          ...(auth ? { authorizedDate: auth } : {}),
          description: cleanDesc(active.description),
          amountCents: active.amountCents,
          ...(active.checkNumber ? { checkNumber: active.checkNumber } : {}),
        });
      }
      active = null;
    };

    for (const line of lines) {
      if (/^(?:account\s+summary|interest\s+summary|important\s+information|fees\s+summary)/i.test(line)) { flush(); section = 'ignore'; continue; }
      if (/^(?:transactions|account\s+activity|date\s+description\b)/i.test(line)) { flush(); section = 'transactions'; continue; }
      if (/^(?:deposits|credits|deposits\s*\/\s*credits)/i.test(line) && !/total/i.test(line)) { flush(); section = 'deposit'; continue; }
      if (/^(?:withdrawals|debits|withdrawals\s*\/\s*debits|checks)/i.test(line) && !/total/i.test(line)) { flush(); section = 'withdrawal'; continue; }
      if (/^total\s+/i.test(line)) { flush(); continue; }
      if (section === 'ignore' || isNoiseLine(line)) continue;
      if (/\b(?:opening|beginning|ending|closing)\s+balance\b/i.test(line)) {
        const { amounts } = splitTrailingAmounts(line);
        if (amounts.length) prevBalance = amounts[amounts.length - 1].cents;
        flush();
        continue;
      }

      const dated = parseLeadingDate(line, period);
      if (dated) {
        flush();
        const { desc, amounts } = splitTrailingAmounts(dated.rest);
        if (!amounts.length) continue;

        let amt = amounts[0];
        let runningBalance = amounts.length >= 2 ? amounts[1].cents : null;

        // Clean optional Capital One "Category" word if it's just Credit/Debit at end of desc
        let cleanD = desc;
        let cueSign = 0;
        const cueMatch = cleanD.match(/\s+(Credit|Debit|Deposit|Withdrawal|Check)$/i);
        if (cueMatch) {
          cueSign = /credit|deposit/i.test(cueMatch[1]) ? 1 : -1;
          cleanD = cleanD.slice(0, cueMatch.index).trim();
        }

        let signedCents = amt.cents;
        if (!amt.explicitSign) {
          if (runningBalance !== null && prevBalance !== null) {
            const delta = runningBalance - prevBalance;
            if (Math.abs(Math.abs(delta) - Math.abs(amt.cents)) <= 1) {
              signedCents = delta >= 0 ? Math.abs(amt.cents) : -Math.abs(amt.cents);
            } else if (cueSign !== 0) {
              signedCents = cueSign * Math.abs(amt.cents);
            } else if (section === 'deposit') {
              signedCents = Math.abs(amt.cents);
            } else if (section === 'withdrawal') {
              signedCents = -Math.abs(amt.cents);
            }
          } else if (cueSign !== 0) {
            signedCents = cueSign * Math.abs(amt.cents);
          } else if (section === 'deposit') {
            signedCents = Math.abs(amt.cents);
          } else if (section === 'withdrawal') {
            signedCents = -Math.abs(amt.cents);
          } else {
            signedCents = -Math.abs(amt.cents);
          }
        }
        if (runningBalance !== null) prevBalance = runningBalance;

        active = {
          date: dated.date,
          description: cleanD || desc,
          amountCents: signedCents,
          checkNumber: extractCheckNumber(cleanD || desc),
        };
      } else if (active) {
        active.description = cleanDesc(active.description + ' ' + line);
        if (!active.checkNumber) active.checkNumber = extractCheckNumber(active.description);
      }
    }
    flush();
    return rows;
  }

  // Generic US bank heuristic fallback
  function parseGeneric(lines, period, openingBalanceCents) {
    let section = null;
    let prevBalance = openingBalanceCents;
    const rows = [];
    let active = null;

    const flush = () => {
      if (active && active.description && active.amountCents !== 0) {
        const auth = active.amountCents < 0 ? extractPurchaseDate(active.description, active.date, period) : null;
        rows.push({
          date: active.date,
          ...(auth ? { authorizedDate: auth } : {}),
          description: cleanDesc(active.description),
          amountCents: active.amountCents,
          ...(active.checkNumber ? { checkNumber: active.checkNumber } : {}),
        });
      }
      active = null;
    };

    for (const line of lines) {
      if (/^(?:account\s+summary|daily\s+(?:ledger\s+)?balances?|important\s+information)/i.test(line)) { flush(); section = 'ignore'; continue; }
      if (/^(?:deposits|additions|credits)\b/i.test(line) && !/total/i.test(line)) { flush(); section = 'deposit'; continue; }
      if (/^(?:withdrawals|subtractions|debits|checks|fees|electronic\s+withdrawals|atm\s+&?\s*debit)/i.test(line) && !/total/i.test(line)) { flush(); section = 'withdrawal'; continue; }
      if (/^(?:transaction\s+(?:detail|history)|account\s+activity)/i.test(line)) { flush(); section = 'mixed'; continue; }
      if (/^total\s+/i.test(line)) { flush(); continue; }
      if (section === 'ignore' || isNoiseLine(line)) continue;
      if (/\b(?:opening|beginning|ending|closing)\s+balance\b/i.test(line)) {
        const { amounts } = splitTrailingAmounts(line);
        if (amounts.length) prevBalance = amounts[amounts.length - 1].cents;
        flush();
        continue;
      }

      const dated = parseLeadingDate(line, period);
      if (dated) {
        flush();
        const { desc, amounts } = splitTrailingAmounts(dated.rest);
        if (!amounts.length || !desc) continue;
        const amt = amounts[0];
        const runningBalance = amounts.length >= 2 ? amounts[1].cents : null;

        let signedCents = amt.cents;
        if (!amt.explicitSign) {
          if (runningBalance !== null && prevBalance !== null && Math.abs(Math.abs(runningBalance - prevBalance) - Math.abs(amt.cents)) <= 1) {
            signedCents = runningBalance - prevBalance >= 0 ? Math.abs(amt.cents) : -Math.abs(amt.cents);
          } else if (section === 'deposit') {
            signedCents = Math.abs(amt.cents);
          } else if (section === 'withdrawal') {
            signedCents = -Math.abs(amt.cents);
          } else if (/\b(?:deposit|credit|payout|direct\s+dep|refund|interest\s+paid)\b/i.test(desc)) {
            signedCents = Math.abs(amt.cents);
          } else {
            signedCents = -Math.abs(amt.cents);
          }
        }
        if (runningBalance !== null) prevBalance = runningBalance;

        active = {
          date: dated.date,
          description: desc,
          amountCents: signedCents,
          checkNumber: extractCheckNumber(desc),
        };
      } else if (active) {
        active.description = cleanDesc(active.description + ' ' + line);
        if (!active.checkNumber) active.checkNumber = extractCheckNumber(active.description);
      }
    }
    flush();
    return rows;
  }

  function computeSummary(rows, openingBalanceCents, closingBalanceCents) {
    let depositsCents = 0;
    let withdrawalsCents = 0;
    for (const r of rows) {
      if (r.amountCents > 0) depositsCents += r.amountCents;
      else withdrawalsCents += r.amountCents;
    }
    const netActivityCents = depositsCents + withdrawalsCents;
    const hasBalances = Number.isSafeInteger(openingBalanceCents) && Number.isSafeInteger(closingBalanceCents);
    const expectedClosingCents = hasBalances ? openingBalanceCents + netActivityCents : null;
    const differenceCents = hasBalances ? closingBalanceCents - expectedClosingCents : null;
    const reconciled = hasBalances ? differenceCents === 0 : null;
    return {
      totals: { depositsCents, withdrawalsCents, netActivityCents, count: rows.length },
      reconciliation: {
        hasBalances,
        openingBalanceCents: Number.isSafeInteger(openingBalanceCents) ? openingBalanceCents : null,
        closingBalanceCents: Number.isSafeInteger(closingBalanceCents) ? closingBalanceCents : null,
        expectedClosingCents,
        differenceCents,
        reconciled,
      },
    };
  }

  function parseStatementPages(pages, { fileName = 'statement.pdf' } = {}) {
    const lines = normalizePages(pages);
    const charCount = lines.join('').replace(/\s+/g, '').length;
    if (charCount < 20) {
      throw new Error('This PDF appears to be a scanned image with no readable text. Download the digital PDF statement from your bank instead.');
    }

    const bankFormat = detectBankFormat(lines);
    const accountLast4 = extractAccountLast4(lines);
    const headerPeriod = extractStatementPeriod(lines);
    const { openingBalanceCents, closingBalanceCents } = extractBalances(lines);

    let rows;
    if (bankFormat === 'bofa') rows = parseBofa(lines, headerPeriod);
    else if (bankFormat === 'capital-one') rows = parseCapitalOne(lines, headerPeriod, openingBalanceCents);
    else rows = parseGeneric(lines, headerPeriod, openingBalanceCents);

    // Fallback to generic if bank-specific parser found 0 rows
    let usedFormat = bankFormat;
    if (!rows.length && bankFormat !== 'generic') {
      const genericRows = parseGeneric(lines, headerPeriod, openingBalanceCents);
      if (genericRows.length) {
        rows = genericRows;
        usedFormat = 'generic';
      }
    }

    if (!rows.length) {
      throw new Error('No transactions could be parsed from this PDF. Check that it is a bank account statement with selectable text.');
    }

    const sortedDates = rows.map(r => r.date).filter(isValidISODate).sort();
    const statementPeriod = headerPeriod || {
      start: sortedDates[0],
      end: sortedDates[sortedDates.length - 1],
    };

    const { totals, reconciliation } = computeSummary(rows, openingBalanceCents, closingBalanceCents);
    return {
      fileName: cleanDesc(String(fileName).replace(/^.*[/\\]/, '')) || 'statement.pdf',
      bankFormat: usedFormat,
      accountLast4,
      statementPeriod,
      rows,
      totals,
      reconciliation,
    };
  }

  let pdfjsPromise = null;
  async function loadPdfJs() {
    if (!pdfjsPromise) {
      pdfjsPromise = import(PDFJS_MODULE_URL).then(mod => {
        const lib = mod.default || mod;
        if (lib.GlobalWorkerOptions) lib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
        return lib;
      }).catch(err => {
        pdfjsPromise = null;
        throw new Error('Could not load the PDF reader. Check your internet connection and try again.');
      });
    }
    return pdfjsPromise;
  }

  async function sha256Hex(arrayBuffer) {
    const digest = await crypto.subtle.digest('SHA-256', arrayBuffer);
    return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
  }

  async function parsePdfFile(file) {
    if (!file) throw new Error('Choose a PDF statement.');
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
    if (!isPdf) throw new Error('Only PDF bank statements are supported.');
    if (file.size > MAX_PDF_BYTES) throw new Error('Choose a PDF file under 10 MB.');
    const buffer = await file.arrayBuffer();
    const header = new Uint8Array(buffer.slice(0, 5));
    const sig = String.fromCharCode(...header);
    if (sig !== '%PDF-') throw new Error('This file does not appear to be a valid PDF.');

    const [fileHash, pdfjs] = await Promise.all([sha256Hex(buffer), loadPdfJs()]);
    const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer) }).promise;
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const tc = await page.getTextContent();
      pages.push(tc.items || []);
    }
    const parsed = parseStatementPages(pages, { fileName: file.name });
    return { ...parsed, fileHash };
  }

  return {
    MAX_PDF_BYTES,
    itemsToLines,
    parseStatementPages,
    computeSummary,
    parsePdfFile,
  };
});
