# WA Driver Theory Test · 西澳驾照理论考试

A practice app for the Western Australia driver's licence theory test (Computerised Theory Test, CTT), designed to be easy for older learners — large text, instant feedback, and full English + Simplified Chinese bilingual support.

**Live app:** https://jhlcode-debug.github.io/WA-Driver-Theory-Test/

## Features

- **Practice Quizzes 练习测验** — all 11 official road-rules quizzes (330 questions) from the [Department of Transport WA](https://www.transport.wa.gov.au/licensing/drivers-licence/get-a-licence/learner-driver-resources/road-rules-theory-test-quiz), with the verified correct answers.
- **Mock Test 模拟考试** — 30 random questions, pass with 24, the same as the real test.
- **Learn Mode 学习模式** — browse every question with the correct answer highlighted, for fast study.
- **My Mistakes 我的错题** — wrong answers are saved automatically; review them until they're gone.
- **Bilingual** — toggle between English, 中文, or both at once.
- **Read aloud 朗读** — questions and options can be spoken out loud.
- Works on a phone like an app (add to home screen), remembers best scores.

## Notes

- Question data was collected from the official DoT WA practice quizzes on 2026-12-20 (`data.js`). Chinese translations are provided for study help only — the real test is in English (oral tests with a translator are available from DTMI).
- Real CTT: 30 questions, 24 correct to pass, $22.40 fee (Dec 2026).

## Development

Plain HTML/CSS/JS, no build step. Open `index.html` via any static server.
