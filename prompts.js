/* Prompts and output formats for the AI. The same file is used by the
   website (preview) and by the server function (production), so both
   give the same results. */
(function (root) {
  const CV_FORMAT = `{
  "name": "full name exactly as in the source",
  "title": "professional title / target role line",
  "location": "City, Country",
  "phone": "", "email": "", "linkedin": "", "website": "",
  "summary": "3-4 lines",
  "skills": [ { "label": "group name", "items": ["skill", "skill"] } ],
  "experience": [ { "title": "", "company": "", "location": "", "start": "", "end": "", "bullets": ["", ""] } ],
  "education": [ { "degree": "", "school": "", "location": "", "start": "", "end": "", "details": "" } ],
  "certifications": [ { "name": "", "issuer": "", "date": "" } ],
  "languages": [ { "name": "", "level": "" } ],
  "extras": [ { "heading": "", "items": [""] } ],
  "labels": { "summary": "", "skills": "", "experience": "", "education": "", "certifications": "", "languages": "" },
  "dir": "ltr or rtl",
  "notes": ["short advice for the candidate"]
}`;

  function cvPrompt({ source, language, target, uiLang, fromImages, mode }) {
    const keep = mode === 'format';
    return `You are a senior recruiter and ATS (applicant tracking system) CV writer.
${keep ? `FORMAT ONLY: put the candidate's CV below into a clean ATS structure WITHOUT rewriting it. Keep the candidate's own wording for the summary and every bullet; only fix clear spelling mistakes, split long paragraphs into bullets, and place each item in the right section. Ignore the rewriting rules below where they would change the candidate's words.` : `Rewrite the candidate's CV below into a clean, ATS-friendly CV.`}

OUTPUT LANGUAGE: ${language}. Write every field in ${language}, except proper nouns (people, companies, schools, products), emails, phone numbers and links, which stay exactly as in the source.
${target ? `TARGET ROLE: ${target}. Tailor the title, summary, skill order and bullet wording to this role, using its common ATS keywords, but only where the candidate's real background supports them.` : 'No target role was given: keep the candidate\'s current direction.'}

RULES
- Never invent facts. Do not add employers, dates, degrees, certificates, numbers, tools or achievements that are not in the source. If the source has a number, keep it; if it has none, write a strong bullet without a number.
- Fix spelling and grammar. Use strong action verbs, past tense for past roles and present tense for the current role.
- 3 to 6 bullets per recent role, 2 to 4 for older or short roles; each bullet one line or two at most, no full stops at the end.
- Experience and education in reverse chronological order (newest first).
- Dates in one consistent short form, for example "Mar 2026" and "Present" (translated into ${language}). Use "" when a date is unknown.
- Summary: 3 to 4 lines, third person without pronouns, no clichés such as "hard-working" or "team player".
- Skills: 2 or 3 groups (for example technical skills, tools, soft skills), 4 to 10 items each, most relevant first. No ratings or bars.
- Put courses and training under certifications. Put projects, volunteering, awards or memberships in "extras" only if the source has them.
- Do not include photo, age, date of birth, marital status, religion, nationality, gender, military status, ID numbers, salary or references.
- labels: the section headings written in ${language} (for English: Professional Summary, Skills, Professional Experience, Education, Certifications & Courses, Languages).
- dir: "rtl" if ${language} is written right to left (Arabic, Hebrew, Persian, Urdu), otherwise "ltr".
- notes: 3 to 5 short, specific tips in ${uiLang === 'ar' ? 'Egyptian Arabic' : 'English'} telling the candidate what is missing or weak and what to add (for example numbers, a missing date, a LinkedIn link). Do not repeat the CV.
- Use empty strings and empty lists for anything the source does not have. Never write placeholders like "N/A" or "[Company]".
${fromImages ? '- The CV is given as page images: read them carefully.\n' : ''}
Answer with JSON only, in exactly this shape:
${CV_FORMAT}

CANDIDATE CV:
"""
${source}
"""`;
  }

  const LI_FORMAT = `{
  "name": "", "location": "",
  "headline": "max 220 characters",
  "about": "max 2600 characters, short paragraphs separated by blank lines",
  "experience": [ { "title": "", "company": "", "dates": "", "description": "max 600 characters, 2-4 short lines or bullets" } ],
  "top_skills": ["5 skills"],
  "skills": ["15 to 25 skills"],
  "banner": "max 8 words for the cover image",
  "custom_url": "lowercase-name-suggestion",
  "open_to": ["2 to 4 job titles"],
  "featured": ["3 ideas for the Featured section"],
  "tips": ["short tips"]
}`;

  function linkedinPrompt({ source, language, target, uiLang, fromImages }) {
    return `You are a LinkedIn profile expert and senior recruiter.
Write the content of this person's LinkedIn profile from the material below.

PROFILE LANGUAGE: ${language} (proper nouns, companies and links stay as in the source).
${target ? `TARGET ROLE: ${target}. Use the keywords recruiters search for this role, only where the background supports them.` : ''}

RULES
- Never invent employers, dates, degrees, numbers or achievements.
- headline (max 220 characters): role | specialty | value or proof | 2-3 keywords, separated by " | ". No emojis, no "seeking opportunities".
- about (max 2600 characters): a first line that hooks, then what the person does and for whom, 2-3 proof points from the source, core skills as a short line, and a closing line on what they are open to. Short paragraphs. First person. No clichés.
- experience: one entry per role, newest first, with a short description that reads well on LinkedIn.
- top_skills: the 5 skills to pin. skills: 15 to 25 searchable skills.
- banner: a short line for the cover image.
- custom_url: a clean suggestion for linkedin.com/in/... made from the name, lowercase with hyphens.
- open_to: job titles for "Open to work".
- featured: 3 ideas the person can pin (posts, documents, certificates).
- tips: 3 to 5 short tips in ${uiLang === 'ar' ? 'Egyptian Arabic' : 'English'} about the photo, banner, activity and anything missing.
- Use empty strings and lists for anything unknown. No placeholders.
${fromImages ? '- The material is given as page images: read them carefully.\n' : ''}
Answer with JSON only, in exactly this shape:
${LI_FORMAT}

MATERIAL:
"""
${source}
"""`;
  }

  const REVIEW_FORMAT = `{
  "score": 0,
  "verdict": "one sentence",
  "categories": [ { "key": "format|sections|keywords|impact|clarity|contact", "name": "", "score": 0, "comment": "one short sentence" } ],
  "strengths": ["", ""],
  "fixes": [ { "priority": "high|medium|low", "text": "" } ],
  "keywords_missing": [""],
  "ats_issues": [""]
}`;

  function reviewPrompt({ source, target, uiLang, fromImages, layoutHints }) {
    return `You are a senior recruiter who screens CVs with ATS (applicant tracking systems) every day.
Assess the CV below honestly. Do NOT rewrite it.
${target ? `TARGET ROLE: ${target}. Judge the keyword match against this role.` : 'No target role given: judge against the role the CV itself aims at.'}
${layoutHints ? `FILE FACTS (measured from the file): ${layoutHints}` : ''}

Score 0-100 for how well this CV will pass ATS screening and impress a recruiter. Be strict: an average CV scores 55-70; 85+ only for an excellent one.
categories: exactly these six keys, each scored 0-10:
- format: ATS-readable layout (one column, no tables/text boxes/images/icons for key info, standard fonts, no header/footer-only contact details)
- sections: standard headings (Summary, Experience, Education, Skills...) and reverse chronological order
- keywords: role keywords and hard skills a recruiter searches for
- impact: action verbs, results and numbers instead of duties
- clarity: length, spelling, consistency of dates and tense, easy to scan
- contact: name, phone, email, city, LinkedIn present and correct
strengths: 2-4 things that are already good. fixes: 4-8 concrete fixes, most important first, each naming what to change. keywords_missing: up to 10 keywords for the role that are missing. ats_issues: anything that may break ATS parsing.
Write verdict, names, comments, strengths, fixes and ats_issues in ${uiLang === 'ar' ? 'Egyptian Arabic (keep CV and HR terms in English)' : 'English'}. Keywords stay in the CV's language.
${fromImages ? 'The CV is given as page images: also judge its visual layout.\n' : ''}
Answer with JSON only, in exactly this shape:
${REVIEW_FORMAT}

CV:
"""
${source}
"""`;
  }


  function revisePrompt({ cv, request, history, language, target, uiLang }) {
    const past = (history || []).slice(-8).map(h => (h.role === 'user' ? 'CANDIDATE: ' : 'YOU: ') + h.text).join('\n');
    return `You are a senior recruiter and ATS CV writer, editing a CV together with the candidate in a chat.
Here is the candidate's current CV as JSON, then their new request. Apply the request to the CV.

RULES
- Change only what the request asks for. Keep everything else exactly as it is, including wording, order and dates.
- The candidate may give you new facts (a new job, a number, a course, a link). Add them as given. Never invent facts the candidate did not give.
- Keep the CV ATS-friendly: plain sections, strong action verbs, no tables, no ratings, no photo, no personal data such as age or marital status.
- Keep the CV in ${language} unless the request asks for another language; if it does, translate every field, set "labels" to the new language and set "dir" to "rtl" for right-to-left languages.
${target ? `- The target role is ${target}.\n` : ''}- If the request is unclear or would mean inventing facts, leave the CV unchanged and ask one short question in "reply".
- reply: one or two short sentences in ${uiLang === 'ar' ? 'Egyptian Arabic (keep CV and HR terms in English)' : 'English'} saying what you changed, or your question.
- notes: keep 3 to 5 short tips that still apply to the new CV, in the same language as before.
${past ? `\nEARLIER IN THIS CHAT:\n${past}\n` : ''}
Answer with JSON only, in exactly this shape:
{ "reply": "", "cv": ${CV_FORMAT} }

CURRENT CV:
"""
${JSON.stringify(cv)}
"""

CANDIDATE'S REQUEST:
"""
${request}
"""`;
  }

  root.Prompts = { cvPrompt, linkedinPrompt, reviewPrompt, revisePrompt };
  if (typeof module !== 'undefined') module.exports = root.Prompts;
})(typeof window !== 'undefined' ? window : globalThis);
