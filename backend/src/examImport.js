// Reads an exam paper out of a PDF and returns it as questions the exam builder
// can take. Gemini is the first reader; if its quota is gone (or it fails for any
// other reason) the same text goes to Groq and the answer comes back in the same
// shape. Nothing here invents a correct answer: if the paper does not state one,
// the question comes back without an answer for the teacher to fill in.
import { extractText, getDocumentProxy } from 'unpdf';
import mammoth from 'mammoth';

// Model names move: a model that answered last month can be closed to new keys.
// The list is tried in order, so one closed name does not break the feature.
const GEMINI_MODELS = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite,gemini-2.5-flash')
  .split(',')
  .map(name => name.trim())
  .filter(Boolean);
const GROQ_MODELS = (process.env.GROQ_MODEL || 'openai/gpt-oss-120b,openai/gpt-oss-20b')
  .split(',')
  .map(name => name.trim())
  .filter(Boolean);
const GEMINI_MODEL = GEMINI_MODELS[0];
const GROQ_MODEL = GROQ_MODELS[0];
const MAX_TEXT_CHARS = 60000;
const SCANNED_IF_SHORTER_THAN = 20;

const RULES = `You read exam papers and turn them into structured questions.
Rules:
- Copy every question exactly as it is written, in the language it is written in. Never translate, shorten or paraphrase.
- Arabic is written right to left, and the text you are given is already in the right order. Copy its words in exactly that order. Never reverse a line, never reorder its words, and never "fix" the direction of Arabic text: what you are given is correct.
- type: "MCQ" when the question has choices, "TRUE_FALSE" when it is a true/false statement, "SHORT" for a one-line written answer, "LONG" for an essay or a long written answer.
- Papers are usually split into headed groups ("Group 1: Complete the following", "Mention the scientific term", "Match column (A) with column (B)", "Answer the following questions", "Choose the correct answer", "True or False"). The heading decides the type of every question under it, so put the heading exactly as printed in "group".
  - Complete the following / fill in the blank -> SHORT
  - Mention the scientific term / define -> SHORT
  - Match column (A) with column (B) -> one SHORT question per row of column (A): the question is "Match: <the item from column A>" and the answer is the letter's text from column (B) when the paper's key shows it. Skip a column (B) entry that no row uses.
  - Answer the following questions -> LONG
  - Choose the correct answer -> MCQ
  - True or False -> TRUE_FALSE
- A fill-in-the-blank question keeps its gap exactly where the paper has it. Write every gap the paper leaves for an answer as the token [[gap]], and nothing else: "Switches examine the [[gap]] in the frame." Do this even when the paper shows the gap as empty space. A question with two ruled lines under it is a written answer, not a one-line answer.
- Never copy the ruled lines, the "Answer: ____" line or the "( True / False ) Correction: ____" tail into the question text.
- "LONG" means the paper expects a paragraph or more: an essay, an explanation, a description, a discussion, a comparison, "give reasons", "in your own words", or a question worth three marks or more, or one with lines or space left for writing. A question that asks the reader to explain or describe is LONG even if it also has a blank in it.
- "SHORT" means one word or one line answers it: a name, a date, a number, a definition, a single fact, or a fill-in-the-blank.
- options: the choices exactly as printed, without their "A)", "1." or "•" markers. Leave it empty for anything that is not MCQ.
- answer: for MCQ the exact text of the correct choice; for TRUE_FALSE "TRUE" or "FALSE".
- Work in two steps. First read the whole paper and find its answer key: many papers print one at the end, numbered to match the questions, and sometimes as a letter (A, B, C) for a choice. Then answer each question from that key.
- If the paper states no answer for an MCQ or a TRUE_FALSE question, work out the correct answer yourself and give it.
- For SHORT and LONG questions only give the answer the paper states. If it states none, leave it empty. Never make up a written answer, not even for a fill-in-the-blank.
- from: "paper" when the paper prints the answer, "knowledge" when you worked it out yourself, "none" when there is no answer.
- points: the marks the paper prints for the question. If it prints none, use 1.
- Do not invent questions, do not merge two questions into one, do not drop any, and keep the paper's order.
Return only JSON in this shape:
{"questions":[{"question":"...","type":"MCQ","options":["...","..."],"answer":"...","points":1}]}`;

const RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    questions: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          question: { type: 'STRING' },
          type: { type: 'STRING', enum: ['MCQ', 'TRUE_FALSE', 'SHORT', 'LONG'] },
          options: { type: 'ARRAY', items: { type: 'STRING' } },
          answer: { type: 'STRING' },
          from: { type: 'STRING', enum: ['paper', 'knowledge', 'none'] },
          group: { type: 'STRING' },
          points: { type: 'NUMBER' }
        },
        required: ['question', 'type']
      }
    }
  },
  required: ['questions']
};

// What a paper says about the people on it. An exam header usually carries the
// student's name, class, seat number, school and teacher, and none of that helps
// read the questions. It is taken out here, on the server, before the text is sent
// to any reader, so a class list never leaves for a model provider.
const PERSONAL_LABELS = [
  // A label and its value. "Group 1:" is a group heading, not a group of students,
  // so a Group label followed by a number is left alone.
  /^(?:student'?s?\s+name|pupil'?s?\s+name|name\s+of\s+(?:the\s+)?student|student|name)\s*[:\-–]/i,
  /^(?:class|grade|section|form|division|stream)\s*[:\-–]/i,
  /^(?:group)\s*[:\-–]\s*(?!\d)/i,
  /^(?:student\s*(?:id|number|no\.?|code)|seat\s*(?:number|no\.?|code)|id\s*(?:number|no\.?)|registration\s*(?:number|no\.?)|roll\s*(?:number|no\.?))\s*[:\-–]/i,
  /^(?:school|teacher|instructor|supervisor|examiner)\s*[:\-–]/i,
  /^(?:date|academic\s+year|term|semester|period)\s*[:\-–]/i,
  /^(?:اسم\s+الطالب|اسم\s+الطالبة|اسم\s+الطالبه|الاسم|اسم)\s*[:：\-–]/,
  /^(?:الصف|الفصل|الشعبة|المجموعة|المستوى)\s*[:：\-–]/,
  /^(?:رقم\s+الجلوس|رقم\s+الطالب|رقم\s+الطالبة|كود\s+الطالب|كود\s+الطالبه)\s*[:：\-–]?/,
  /^(?:المدرسة|اسم\s+المدرسة|المعلم|المعلمة|المعلمه|المدرّس)\s*[:：\-–]/,
  /^(?:التاريخ|العام\s+الدراسي|الفصل\s+الدراسي|الزمن|الوقت)\s*[:：\-–]/
];

// A line that is only a name, near the top of the paper. Anything that names the
// paper itself, a group or an instruction is kept, and so is anything with a digit.
const NOT_A_NAME = /(?:complete|answer|choose|true|false|match|mention|define|explain|group|unit|lesson|exam|test|quiz|worksheet|question|paper|sheet|revision|summary|اكمل|أكمل|اجب|أجب|اختر|صح|خطأ|صل|عرف|اشرح|اذكر|الوحدة|الدرس|امتحان|ورقة|اسئلة|أسئلة|السؤال|الفرقة|المراجعة|ملخص)/i;
const NAME_SHAPE = /^[\p{L}][\p{L}\s.'\-]{1,40}$/u;

export function stripPersonalInfo(input) {
  const text = String(input ?? '').replace(/\r/g, '');
  const lines = text.split('\n');
  let headerLeft = 8;
  const kept = [];
  for (const line of lines) {
    const value = line.trim();
    if (!value) { kept.push(line); continue; }
    if (headerLeft > 0) {
      headerLeft -= 1;
      if (PERSONAL_LABELS.some(pattern => pattern.test(value))) continue;
      const words = value.split(/\s+/);
      if (words.length <= 4 && NAME_SHAPE.test(value) && !NOT_A_NAME.test(value) && !/[?؟:=/()]/.test(value)) continue;
    } else if (PERSONAL_LABELS.some(pattern => pattern.test(value))) {
      continue;
    }
    kept.push(line);
  }
  return kept
    .join('\n')
    // An address or a long number identifies a person too, wherever it sits.
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[removed]')
    .replace(/(?<![\d.])(?:\+?\d[\d\s-]{8,}\d)(?![\d.])/g, match =>
      (match.replace(/\D/g, '').length >= 10 ? '[removed]' : match))
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// A Word paper is a zip of XML, and mammoth reads the text out of it without
// caring about the layout. Teachers hand over .docx far more often than PDFs.
export async function readDocxText(buffer) {
  let raw = '';
  try {
    const result = await mammoth.extractRawText({ buffer });
    raw = String(result?.value || '');
  } catch (error) {
    const wrapped = new Error('This Word file could not be opened. Save it again as .docx, or export it as a PDF.');
    wrapped.statusCode = 422;
    throw wrapped;
  }
  const clean = raw.replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!clean) {
    const wrapped = new Error('That Word file has no text in it. If the paper is a picture inside the file, export it as a PDF or take a photo of it instead.');
    wrapped.statusCode = 422;
    throw wrapped;
  }
  return clean;
}

// Arabic papers are the main use, and some PDFs hand their text back in visual
// order with presentation forms: every letter is the shaped glyph (U+FB50-FDFF,
// U+FE70-FEFF) and the line reads backwards. NFKC turns the glyphs back into
// letters, and a line that came out that way is reversed into reading order, with
// the Latin and number runs and the brackets put back the right way round.
const ARABIC_PRESENTATION = /[\uFB50-\uFDFF\uFE70-\uFEFF]/;
const MIRROR = { '(': ')', ')': '(', '[': ']', ']': '[', '{': '}', '}': '{', '<': '>', '>': '<', '\u00AB': '\u00BB', '\u00BB': '\u00AB' };

// A lam-alef is one glyph but two letters. Expanding it before the line is
// reversed keeps them in reading order; expanding it afterwards would swap them.
const LIGATURES = { '\uFEF5': '\u0644\u0622', '\uFEF6': '\u0644\u0622', '\uFEF7': '\u0644\u0623', '\uFEF8': '\u0644\u0623', '\uFEF9': '\u0644\u0625', '\uFEFA': '\u0644\u0625', '\uFEFB': '\u0644\u0627', '\uFEFC': '\u0644\u0627' };

function reverseVisualLine(line) {
  const expanded = Array.from(line).map(ch => LIGATURES[ch] || ch).join('');
  const flipped = Array.from(expanded).reverse().join('')
    .replace(/[A-Za-z0-9]+(?:[.'\u2019][A-Za-z0-9]+)*/g, run => Array.from(run).reverse().join(''));
  // The brackets are not mirrored here: turning a visual line around already puts
  // them the right way round, and mirroring them a second time left a question
  // numbered "(1)" reading "1(", which then looked reversed to the reader model.
  return flipped;
}

const ARABIC_LETTER = /[\u0621-\u064A]/;

// A line that opens with a full stop or a question mark, or closes with a bracket
// or a numbered marker, was written right to left and then turned around: real
// Arabic ends its sentences with punctuation and starts them with the number.
const BIDI_MARKS = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;
function looksReversed(line) {
  // Extraction can leave the direction marks the PDF used around a line. They sit
  // in front of the full stop, so the test has to look past them.
  const t = line.replace(BIDI_MARKS, '').trim();
  if (!t) return false;
  // In a line stored in visual order the sentence's full stop, or its number
  // mark, sits at the START of the string, and an opening bracket is left at the
  // END. A line that merely ends with ")" is not evidence of anything: a normal
  // Arabic question numbered "(1)" ends that way too.
  if (/^[.\u061F\u060C!]/.test(t)) return true;
  if (/^[)\]]/.test(t)) return true;
  if (/[)\]]\s*$/.test(t)) return true;
  if (/[\u0028\u005B]\s*$/.test(t)) return true;
  return false;
}

export function normalizeArabicText(input) {
  const text = String(input ?? '');
  if (!text) return '';
  const lines = text.split('\n');
  const arabicLines = lines.filter(line => ARABIC_LETTER.test(line));
  // Whether the page is in visual order is decided for the page, not per line: a
  // heading with no punctuation at either end still belongs to a reversed page.
  const reversedLines = arabicLines.filter(looksReversed).length;
  const pageIsReversed = arabicLines.length > 0 && reversedLines / arabicLines.length >= 0.5;
  return lines.map(line => {
    const hasArabic = ARABIC_LETTER.test(line);
    const visual = ARABIC_PRESENTATION.test(line);
    let out = line;
    if (visual) out = out.normalize('NFKC');
    if (hasArabic && (pageIsReversed || visual)) out = reverseVisualLine(out);
    return out.normalize('NFKC').replace(BIDI_MARKS, '').replace(/\u0640/g, '').replace(/[\u200C\u200D]/g, '');
  }).join('\n');
}

// Text that already reads in the right order only needs its presentation forms
// folded and its joining marks dropped. Running the page reversal on it a second
// time would flip it back: a question that ends with its "(1)" mark looks exactly
// like a reversed line to the detector.
// A string the reader model hands back can still be in the order the glyphs sit on
// the page, which is what happens when the model reads the rendered PDF itself. A
// line that begins with the sentence's full stop or question mark is that shape;
// a line that begins with its own words is already correct and is left alone.
export function unReverseIfVisual(input) {
  const text = cleanArabic(input);
  return /^[.\u061F\u060C!]/.test(text.trim()) ? reverseVisualLine(text) : text;
}

export function cleanArabic(input) {
  return String(input ?? '')
    .normalize('NFKC')
    .replace(/\u0640/g, '')
    .replace(/[\u200C\u200D]/g, '');
}

export async function readPdfText(buffer) {
  let pdf;
  try {
    pdf = await getDocumentProxy(new Uint8Array(buffer));
  } catch (error) {
    const wrapped = new Error('This PDF could not be opened. It may be password protected or damaged. Try exporting it again.');
    wrapped.statusCode = 422;
    throw wrapped;
  }
  let totalPages = 0;
  let text = '';
  try {
    const extracted = await extractText(pdf, { mergePages: true });
    totalPages = extracted.totalPages;
    text = extracted.text;
  } catch (error) {
    const wrapped = new Error('This PDF could not be read. Try exporting it again from the program that made it.');
    wrapped.statusCode = 422;
    throw wrapped;
  }
  const clean = normalizeArabicText(String(text || '')).replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').trim();
  return { pages: Number(totalPages) || 0, text: clean };
}

function stripOptionMarker(value) {
  return String(value ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[A-Ha-h][).:\-]\s+/, '')
    .replace(/^\d+[).:\-]\s+/, '')
    .trim();
}

function pickOption(options, raw) {
  const answer = String(raw ?? '').replace(/\s+/g, ' ').trim();
  if (!answer) return '';
  const lower = answer.toLowerCase();
  const direct = options.find(o => o.toLowerCase() === lower);
  if (direct) return direct;
  const withoutMarker = options.find(o => o.toLowerCase() === stripOptionMarker(answer).toLowerCase());
  if (withoutMarker) return withoutMarker;
  const letter = /^[A-H]$/i.test(answer) ? options[answer.toUpperCase().charCodeAt(0) - 65] : '';
  if (letter) return letter;
  const contained = options.find(o => lower.includes(o.toLowerCase()) || o.toLowerCase().includes(lower));
  return contained || '';
}

// The heading over a group of questions is the most reliable statement of what the
// paper wants, so it outranks the wording of any single sentence under it.
function typeFromGroup(group) {
  const heading = String(group || '').toLowerCase();
  if (!heading) return '';
  if (/match|صل|وصّل|وصل\s+بين/.test(heading)) return 'SHORT';
  if (/complete|fill\s+in|blank|أكمل|اكمل|أتمم/.test(heading)) return 'SHORT';
  if (/scientific\s+term|the\s+term|definition|define|المصطلح\s+العلمي|عرّف|عرف/.test(heading)) return 'SHORT';
  if (/true\s*(?:or|\/|and)\s*false|صح\s*(?:أو|او|و)\s*خطأ/.test(heading)) return 'TRUE_FALSE';
  if (/choose\s+the\s+correct|choose\s+the\s+right|multiple\s+choice|\bmcq\b|اختر\s+(?:الإجابة|الاجابة)/.test(heading)) return 'MCQ';
  if (/answer\s+the\s+following|give\s+reasons|explain|discuss|describe|mention|essay|أجب|اجب|اشرح|علل|ناقش/.test(heading)) return 'LONG';
  return '';
}

const ESSAY_VERB = /^(explain|describe|discuss|compare|contrast|analyse|analyze|evaluate|justify|criticise|criticize|illustrate|outline\s+in\s+detail|write\s+(?:a|an)\s+(?:short\s+)?(?:paragraph|essay|note)|give\s+(?:a\s+)?(?:detailed|full)\s+(?:account|explanation)|in\s+your\s+own\s+words)\b/i;
const ESSAY_VERB_AR = /^(اشرح|اشرحي|وضّح|وضح|ناقش|قارن|علل|حلل|قيّم|قيم|فسر|برر|اذكر\s+السبب|اذكر\s+الأسباب|اكتب\s+(?:فقرة|مقال|موضوع)|بيّن|بين\s+السبب)/;

export function normalizeQuestions(raw) {
  const list = Array.isArray(raw?.questions) ? raw.questions : [];
  const out = [];
  for (const item of list) {
    // A gap the paper leaves as empty space becomes visible dots before anything
    // collapses the spaces, so the reader of the exam can see where the answer goes.
    let text = unReverseIfVisual(String(item?.question ?? item?.questionText ?? ''))
      .replace(/\[\[\s*gap\s*\]\]/gi, ' ....... ')
      .replace(/[ \t]{3,}/g, ' ....... ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^(?:Q(?:uestion)?\s*)?\d{1,3}\s*[).:\-]\s*/i, '')
      .replace(/^(?:Q(?:uestion)?\s*\d{1,3}\s*[).:\-]?\s*)/i, '')
      .replace(/\s*Answer\s*:\s*_*\s*$/i, '')
      .replace(/\s*\(\s*true\s*\/\s*false\s*\)\s*correction\s*:?\s*_*\s*$/i, '')
      .replace(/\s*\(\s*صح\s*\/\s*خطأ\s*\)\s*_*\s*$/i, '')
      .trim()
      .slice(0, 2000);
    if (!text) continue;
    let options = (Array.isArray(item?.options) ? item.options : [])
      .map(stripOptionMarker)
      .filter(Boolean)
      .filter((value, index, all) => all.findIndex(other => other.toLowerCase() === value.toLowerCase()) === index)
      .slice(0, 8);
    const declared = String(item?.type ?? '').toUpperCase().replace(/[^A-Z_]/g, '');
    const declaredType = ['MCQ', 'TRUE_FALSE', 'SHORT', 'LONG'].includes(declared);
    let type = declaredType ? declared : (options.length >= 2 ? 'MCQ' : 'SHORT');
    if (type === 'MCQ' && options.length < 2) { type = 'SHORT'; options = []; }
    // "Complete: ......" with no choices is a one-line answer, and the blank stays
    // in the question text exactly where the paper put it. This only decides the
    // type when the reader did not give one: a blank inside an essay question must
    // never turn that essay into a one-line answer.
    // The long ruled line a paper prints for writing on is answer space, not part of
    // the question. A choice question keeps its dots: there they are the gap itself.
    if (type !== 'MCQ') {
      text = text.replace(/[\s_]*_{8,}\s*$/, '').replace(/[\s_]*\.{8,}\s*$/, '').trim();
    }
    const hasBlank = /_{2,}|\.{3,}|…|—{3,}|-{3,}|\.{3,}/.test(text);
    if (!declaredType && hasBlank && options.length < 2 && type !== 'TRUE_FALSE') type = 'SHORT';
    // A question that asks for an explanation, or is worth three marks or more, is
    // a written answer however the reader labelled it.
    const groupType = typeFromGroup(item?.group);
    if (groupType === 'MCQ') { if (options.length >= 2) type = 'MCQ'; else if (type === 'MCQ') { type = 'SHORT'; options = []; } }
    else if (groupType === 'TRUE_FALSE') type = 'TRUE_FALSE';
    else if (groupType) type = groupType;
    else {
      const essayAsked = ESSAY_VERB.test(text.trim()) || ESSAY_VERB_AR.test(text.trim());
      const asksForDefinition = /(the\s+term|the\s+definition\s+of|what\s+is\s+meant\s+by|\bdefine\b)/i.test(text) || /(عرّف|عرف|ما\s+معنى|ما\s+المقصود)/.test(text);
      if (type === 'SHORT' && (Number(item?.points) >= 3 || (essayAsked && !asksForDefinition))) type = 'LONG';
    }
    const rawAnswer = String(item?.answer ?? '').replace(/\s+/g, ' ').trim();
    let answer = '';
    if (type === 'MCQ') answer = pickOption(options, rawAnswer);
    else if (type === 'TRUE_FALSE') {
      const upper = rawAnswer.toUpperCase();
      if (/^(TRUE|T|YES|صح|صحيح|صحیح)$/.test(upper)) answer = 'TRUE';
      else if (/^(FALSE|F|NO|خطأ|خطا|خطأ\\.)$/.test(upper)) answer = 'FALSE';
    } else answer = rawAnswer.slice(0, 500);
    // Some readers fold the choices into the question text as well as listing them.
    // When every choice appears after the question, the question stops where they start.
    if (type === 'MCQ' && options.length >= 2) {
      const lower = text.toLowerCase();
      const at = lower.indexOf(options[0].toLowerCase());
      if (at > 0 && options.every(option => lower.slice(at).includes(option.toLowerCase()))) {
        let cut = text.slice(0, at).replace(/[\s\-–—:,(]+$/, '').trim();
        cut = cut.replace(/[A-Ha-h][).:\-]\s*$/, '').replace(/[\s\-–—:,(]+$/, '').trim();
        if (cut.length >= 8) text = cut;
      }
    }
    const answerFrom = String(item?.from || '').toLowerCase();
    // His rule: the AI may answer a choice or a true/false question itself, but a
    // written answer is only kept when the paper prints it. Otherwise it stays blank.
    if ((type === 'SHORT' || type === 'LONG') && answerFrom !== 'paper') answer = '';
    const points = Math.min(100, Math.max(0.5, Number(item?.points) || 1));
    out.push({
      questionText: text,
      questionType: type,
      options: type === 'MCQ' ? options : [],
      correctAnswer: answer,
      workedOut: !!answer && answerFrom === 'knowledge' && (type === 'MCQ' || type === 'TRUE_FALSE'),
      points
    });
    if (out.length >= 60) break;
  }
  return out;
}

async function callGemini({ text, fileBuffer, mimeType, model = GEMINI_MODEL }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY is not set');
  const parts = [];
  if (text) parts.push({ text: RULES + '\n\nExam paper:\n' + text });
  else parts.push({ text: RULES + '\n\nThe exam paper is attached as a PDF. Read every page of it.' });
  if (fileBuffer) parts.push({ inline_data: { mime_type: mimeType || 'application/pdf', data: fileBuffer.toString('base64') } });
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json', responseSchema: RESPONSE_SCHEMA }
    })
  });
  const body = await response.text();
  if (!response.ok) throw new Error(`Gemini ${response.status}: ${body.slice(0, 300)}`);
  const data = JSON.parse(body);
  const answer = data?.candidates?.[0]?.content?.parts?.map(part => part?.text || '').join('') || '';
  if (!answer.trim()) throw new Error('Gemini returned nothing');
  return JSON.parse(answer);
}

async function callGroq(text, model = GROQ_MODEL) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('GROQ_API_KEY is not set');
  if (!text) throw new Error('there is no text to send to Groq');
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: RULES },
        { role: 'user', content: 'Exam paper:\n' + text }
      ]
    })
  });
  const body = await response.text();
  if (!response.ok) throw new Error(`Groq ${response.status}: ${body.slice(0, 300)}`);
  const data = JSON.parse(body);
  const answer = data?.choices?.[0]?.message?.content || '';
  if (!answer.trim()) throw new Error('Groq returned nothing');
  return JSON.parse(answer);
}

// Reading questions and reading the answer key are two different jobs, and a
// small model does the second one badly when it is doing both at once. So the
// questions are read first, then the answers are asked for on their own: one
// answer per question, or "" when the paper does not state it.
const ANSWER_SCHEMA = {
  type: 'OBJECT',
  properties: {
    answers: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { answer: { type: 'STRING' }, from: { type: 'STRING', enum: ['paper', 'knowledge', 'none'] } },
        required: ['answer']
      }
    }
  },
  required: ['answers']
};

function answerPrompt(text, questions) {
  const list = questions.map((question, index) => {
    const choices = question.options.length ? ' | choices: ' + question.options.join(' / ') : '';
    return (index + 1) + '. ' + question.questionText + choices;
  }).join('\n');
  return `Below is the text of an exam paper, then a numbered list of its questions.
The paper may print an answer key, sometimes at the end and sometimes as a letter (A, B, C) for a choice.
For each question:
- If the paper states the answer (an answer key, a worked answer, a marked choice), give it and set "from":"paper".
- If the paper states nothing and the question is a choice or a true/false question, work out the correct answer yourself and set "from":"knowledge".
- If the paper states nothing and the question needs a written answer, give "" and set "from":"none". Never make up a written answer.
A choice question's answer must be the exact text of the right choice, not the letter. A true/false answer is TRUE or FALSE.
Return only JSON: {"answers":[{"answer":"...","from":"paper|knowledge|none"}]} with exactly one entry per question, in the same order.

${text ? 'Exam paper:\n' + text : 'The exam paper is attached. Read it before answering.'}

Questions:
${list}`;
}

async function askAnswersGemini({ text, questions, model, fileBuffer = null, mimeType = 'application/pdf' }) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY is not set');
  const parts = [{ text: answerPrompt(text, questions) }];
  // A photo or a scanned PDF has no text to send, so the answer pass reads the
  // same file the questions were read from.
  if (fileBuffer) parts.push({ inline_data: { mime_type: mimeType || 'application/pdf', data: fileBuffer.toString('base64') } });
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature: 0, responseMimeType: 'application/json', responseSchema: ANSWER_SCHEMA }
    })
  });
  const body = await response.text();
  if (!response.ok) throw new Error(`Gemini answers ${response.status}: ${body.slice(0, 200)}`);
  const answer = (JSON.parse(body)?.candidates?.[0]?.content?.parts || []).map(part => part?.text || '').join('');
  return JSON.parse(answer);
}

async function askAnswersGroq({ text, questions, model }) {
  const key = process.env.GROQ_API_KEY;
  if (!key) throw new Error('GROQ_API_KEY is not set');
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: answerPrompt(text, questions) }]
    })
  });
  const body = await response.text();
  if (!response.ok) throw new Error(`Groq answers ${response.status}: ${body.slice(0, 200)}`);
  return JSON.parse(JSON.parse(body)?.choices?.[0]?.message?.content || '{}');
}

function applyAnswers(questions, parsed) {
  const list = Array.isArray(parsed?.answers) ? parsed.answers : [];
  let workedOut = 0;
  questions.forEach((question, index) => {
    if (question.correctAnswer) return;
    const entry = list[index];
    const source = typeof entry === 'object' && entry ? String(entry.from || '') : '';
    const raw = String(typeof entry === 'object' && entry ? entry.answer ?? '' : entry ?? '').replace(/\s+/g, ' ').trim();
    if (!raw) return;
    if (question.questionType === 'MCQ') {
      question.correctAnswer = pickOption(question.options, raw);
      if (question.correctAnswer && source === 'knowledge') workedOut += 1;
    } else if (question.questionType === 'TRUE_FALSE') {
      const upper = raw.toUpperCase();
      if (/^(TRUE|T|YES|صح|صحيح)$/.test(upper)) question.correctAnswer = 'TRUE';
      else if (/^(FALSE|F|NO|خطأ|خطا)$/.test(upper)) question.correctAnswer = 'FALSE';
      if (question.correctAnswer && source === 'knowledge') workedOut += 1;
    } else if (source === 'paper') question.correctAnswer = raw.slice(0, 500);
    // A written answer the model made up is not kept, and is not counted as one.
  });
  return workedOut;
}

export async function extractExamFromSource({ buffer = null, text: typedText = '', mimeType = 'application/pdf', kind = '' } = {}) {
  const typed = cleanArabic(String(typedText || '')).replace(/\r/g,'').trim();
  const isImage = !typed && (kind === 'image' || /^image\//i.test(String(mimeType || '')));
  const isWord = !typed && (kind === 'docx' || /wordprocessingml/i.test(String(mimeType || '')) || /\.docx$/i.test(String(mimeType || '')));
  const read = typed
    ? { pages: 0, text: typed }
    : isImage
      ? { pages: 1, text: '' }
      : isWord
        ? { pages: 0, text: await readDocxText(buffer) }
        : await readPdfText(buffer);
  const pages = read.pages;
  // Whatever the paper says about the student is gone before any reader sees it.
  const text = stripPersonalInfo(read.text);
  // A photo carries no text to read, so the file itself goes to the reader that
  // can see it. The same is true of a PDF whose pages are pictures.
  const scanned = isImage || (!typed && text.length < SCANNED_IF_SHORTER_THAN);
  const trimmed = text.slice(0, MAX_TEXT_CHARS);
  const attempts = [];

  let parsed = null;
  let provider = '';
  let model = '';
  for (const name of GEMINI_MODELS) {
    try {
      // A scan has no text to send, so Gemini gets the PDF itself and reads the pages.
      parsed = await callGemini(scanned
        ? { text: '', fileBuffer: buffer, mimeType: isImage ? (mimeType || 'image/jpeg') : 'application/pdf', model: name }
        : { text: trimmed, model: name });
      provider = 'gemini';
      model = name;
      break;
    } catch (error) {
      attempts.push(error.message);
    }
  }
  if (!parsed && !isImage) {
    for (const name of GROQ_MODELS) {
      try {
        parsed = await callGroq(trimmed, name);
        provider = 'groq';
        model = name;
        break;
      } catch (second) {
        attempts.push(second.message);
      }
    }
  }

  if (!parsed) {
    console.error('PDF import: every reader failed —', attempts.join(' | '));
    const error = new Error(
      isImage
        ? 'The AI could not read this photo. Take it again with the whole page in frame, in good light, and hold the phone steady.'
        : scanned
          ? 'The AI could not read this PDF. It looks like a scan with no text inside, and the backup reader needs a text PDF. Try a PDF exported from Word or Google Docs, or take a clearer scan and try again.'
          : 'The AI could not read this paper right now. Try again in a minute.'
    );
    error.statusCode = 502;
    error.attempts = attempts;
    throw error;
  }

  const questions = normalizeQuestions(parsed);
  let workedOut = questions.filter(question => question.workedOut).length;
  const needsAnswers = questions.some(question => !question.correctAnswer);
  if (needsAnswers && (trimmed || scanned)) {
    for (const name of (provider === 'groq' ? GROQ_MODELS : GEMINI_MODELS)) {
      try {
        const filled = provider === 'groq'
          ? await askAnswersGroq({ text: trimmed, questions, model: name })
          : await askAnswersGemini({
              text: trimmed,
              questions,
              model: name,
              fileBuffer: trimmed ? null : buffer,
              mimeType: isImage ? (mimeType || 'image/jpeg') : 'application/pdf'
            });
        workedOut += applyAnswers(questions, filled);
        break;
      } catch (error) {
        console.warn('Answer pass failed:', error.message);
      }
    }
  }
  if (!questions.length) {
    const error = new Error('No questions were found in this PDF. If it is a photo or a scan, export it as a text PDF and try again.');
    error.statusCode = 422;
    throw error;
  }

  return {
    questions,
    provider,
    model,
    // What the reader actually received, so a wrong reading order can be traced to
    // the extraction or to the model without another round of guessing.
    sample: text.slice(0, 300).replace(/\s+/g, ' ').trim(),
    pages,
    chars: text.length,
    scanned,
    missingAnswers: questions.filter(question => !question.correctAnswer).length,
    workedOutAnswers: workedOut,
    attempts
  };
}

export const importModels = { GEMINI_MODEL, GROQ_MODEL };
