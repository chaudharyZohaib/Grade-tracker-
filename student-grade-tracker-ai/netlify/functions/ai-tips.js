function averageGrade(grades = {}) {
  const values = Object.values(grades).map(Number).filter((value) => Number.isFinite(value));
  if (!values.length) return 0;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function letterGrade(score) {
  if (score >= 90) return 'A';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

function fallbackTips(student) {
  const grades = student.grades || {};
  const entries = Object.entries(grades).sort((a, b) => b[1] - a[1]);
  const average = averageGrade(grades);
  const strengths = entries
    .filter(([, score]) => Number(score) >= Math.max(75, average))
    .slice(0, 3)
    .map(([subject, score]) => `${subject}: You are doing well at ${score}%. Keep solving mixed practice questions so the score stays stable.`);

  const improvements = entries
    .filter(([, score]) => Number(score) < 75)
    .sort((a, b) => a[1] - b[1])
    .slice(0, 3)
    .map(([subject, score]) => `${subject}: Your score is ${score}%. Spend 25 minutes daily on weak topics, then test yourself with 10 short questions.`);

  if (!improvements.length && entries.length) {
    const [subject, score] = entries[entries.length - 1];
    improvements.push(`${subject}: This is your lowest subject at ${score}%. Review mistakes weekly to push it closer to your top subjects.`);
  }

  return {
    overall:
      average >= 85
        ? `${student.name} has a strong overall average of ${average.toFixed(1)}%. The main goal now is consistency and exam practice.`
        : average >= 70
          ? `${student.name} has a decent average of ${average.toFixed(1)}%, but a few targeted improvements can raise the total percentage quickly.`
          : `${student.name} needs a focused study plan. The current average is ${average.toFixed(1)}%, so improving the weakest subjects first will give the fastest progress.`,
    strengths,
    improvements,
    generalTip: 'Use a simple cycle: revise one topic, solve practice questions, check mistakes, then repeat the same weak area the next day.'
  };
}

function safeJsonParse(text) {
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('AI returned invalid JSON.');
    return JSON.parse(match[0]);
  }
}

export async function handler(event) {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Method not allowed' })
    };
  }

  try {
    const { student } = JSON.parse(event.body || '{}');

    if (!student?.name || !student?.grades || typeof student.grades !== 'object') {
      return {
        statusCode: 400,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ error: 'Missing student data.' })
      };
    }

    const apiKey = process.env.GROQ_API_KEY;

    if (!apiKey) {
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fallbackTips(student))
      };
    }

    const gradeList = Object.entries(student.grades)
      .map(([subject, score]) => `${subject}: ${score}/100 (${letterGrade(Number(score))})`)
      .join(', ');

    const average = averageGrade(student.grades).toFixed(1);

    const prompt = `You are a helpful academic advisor for students. A student named ${student.name} has these grades: ${gradeList}. Their overall average is ${average}/100.

Return only valid JSON with this exact shape:
{
  "overall": "1-2 sentence honest but encouraging assessment",
  "strengths": ["subject: specific positive note and how to keep improving"],
  "improvements": ["subject: specific action plan to gain more marks"],
  "generalTip": "one motivational closing tip"
}

Rules:
- Be practical and student-friendly.
- Mention exact subjects where possible.
- Focus on how to gain more marks.
- No markdown.
- No extra text outside JSON.`;

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
        temperature: 0.3,
        max_tokens: 900,
        messages: [
          {
            role: 'system',
            content: 'You are a helpful academic advisor. Return only valid JSON and no markdown.'
          },
          {
            role: 'user',
            content: prompt
          }
        ]
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Groq error:', errorText);
      return {
        statusCode: 200,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fallbackTips(student))
      };
    }

    const data = await response.json();
    const text = (data.choices?.[0]?.message?.content || '').trim();

    const tips = safeJsonParse(text);

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(tips)
    };
  } catch (error) {
    console.error(error);
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ error: 'Could not generate AI tips.' })
    };
  }
}
