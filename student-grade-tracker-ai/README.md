# Student Grade Tracker AI

A Netlify-ready React project for a DSA student grade tracker. It uses a Binary Search Tree for insert, search, delete, and in-order sorting. It also includes AI academic suggestions through a Netlify serverless function.

## Features

- Add student names and grades
- Store records in a Binary Search Tree
- Search students by name
- Delete students
- Display sorted students with in-order traversal
- Calculate average, letter grade, class average, and class rank
- AI study tips based on each student's marks
- Safe backend AI integration using a Netlify function
- Built-in fallback tips if no API key is added

## Run locally

```bash
npm install
npm run dev
```

## Deploy on Netlify

1. Upload this folder to GitHub.
2. Create a new Netlify site from the GitHub repo.
3. Build command: `npm run build`
4. Publish directory: `dist`
5. Functions directory: `netlify/functions`

## Add Groq AI API key

In Netlify:

Site configuration → Environment variables → Add variable

```bash
GROQ_API_KEY=your_groq_api_key_here
```

Optional:

```bash
GROQ_MODEL=llama-3.3-70b-versatile
```

Do not put your Groq API key inside `src/App.jsx`. Frontend API keys are visible to users.
