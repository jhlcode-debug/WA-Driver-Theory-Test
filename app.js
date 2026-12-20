/* WA Driver Theory Test practice app.
   Data comes from data.js (window.QUIZ_DATA), scraped from the official
   DoT WA road-rules practice quizzes. */
(function () {
  "use strict";

  var DATA = window.QUIZ_DATA;
  var PASS_MARK = 24;   // real WA car CTT: 24 of 30
  var TEST_SIZE = 30;

  var app = document.getElementById("app");

  /* ---------- persistent state ---------- */
  var store = {
    get: function (k, d) {
      try {
        var v = localStorage.getItem("watheory_" + k);
        return v === null ? d : JSON.parse(v);
      } catch (e) { return d; }
    },
    set: function (k, v) {
      try { localStorage.setItem("watheory_" + k, JSON.stringify(v)); } catch (e) {}
    }
  };

  var lang = store.get("lang", "both");          // 'both' | 'en' | 'zh'
  var mistakes = store.get("mistakes", {});      // uid -> true
  var bestScores = store.get("best", {});        // quizNo -> best score

  /* ---------- flatten questions ---------- */
  var allQuestions = [];
  DATA.quizzes.forEach(function (z) {
    z.questions.forEach(function (q) {
      q.uid = z.quiz + "-" + q.id;
      q.quizNo = z.quiz;
      allQuestions.push(q);
    });
  });

  function normKey(q) {
    var o = q.opts.map(function (x) { return x.en; }).sort().join("|");
    return (q.en + "||" + (q.img || "") + "||" + o).toLowerCase();
  }
  var uniqueQuestions = (function () {
    var seen = {}, out = [];
    allQuestions.forEach(function (q) {
      var k = normKey(q);
      if (!seen[k]) { seen[k] = true; out.push(q); }
    });
    return out;
  })();

  function byUid(uid) {
    for (var i = 0; i < allQuestions.length; i++)
      if (allQuestions[i].uid === uid) return allQuestions[i];
    return null;
  }

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function bi(en, zh, enCls, zhCls) {
    var h = "";
    if (lang !== "zh") h += '<span class="' + (enCls || "en") + '">' + esc(en) + "</span>";
    if (lang !== "en" && zh) h += '<span class="cn zh ' + (zhCls || "") + '">' + esc(zh) + "</span>";
    return h;
  }
  function label(en, zh) {   // for buttons: EN + zh inline
    var h = "";
    if (lang !== "zh") h += esc(en);
    if (lang !== "en" && zh) h += '<span class="cn zh">' + esc(zh) + "</span>";
    return h || esc(en);
  }
  var LETTERS = "ABCDEFG";

  /* ---------- speech ---------- */
  function speak(q) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    var parts = [];
    if (lang !== "zh") {
      var t = q.en + ". " + q.opts.map(function (o, i) { return LETTERS[i] + ". " + o.en; }).join(". ");
      var u = new SpeechSynthesisUtterance(t); u.lang = "en-AU"; u.rate = 0.92;
      parts.push(u);
    }
    if (lang !== "en" && q.zh) {
      var tz = q.zh + "。" + q.opts.map(function (o, i) { return LETTERS[i] + "，" + (o.zh || o.en); }).join("。");
      var uz = new SpeechSynthesisUtterance(tz); uz.lang = "zh-CN"; uz.rate = 0.95;
      parts.push(uz);
    }
    parts.forEach(function (u) { window.speechSynthesis.speak(u); });
  }
  function stopSpeech() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  }

  /* ---------- rendering scaffold ---------- */
  function render(html) {
    stopSpeech();
    app.innerHTML = html;
    window.scrollTo(0, 0);
  }
  function topbar(title, backTo) {
    return '<div class="topbar">' +
      '<button class="back" data-act="back" data-to="' + esc(backTo) + '">&#8592; ' +
        (lang === "zh" ? "返回" : "Back") + "</button>" +
      '<div class="bartitle">' + title + "</div>" +
      '<button class="langbtn" data-act="lang">' + langLabel() + "</button>" +
      "</div>";
  }
  function langLabel() {
    return lang === "both" ? "EN+中文" : lang === "en" ? "EN" : "中文";
  }

  /* ---------- screens ---------- */
  var current = { screen: "home" };

  function go(screen, arg) {
    current = { screen: screen, arg: arg };
    if (screen === "home") renderHome();
    else if (screen === "quizlist") renderQuizList();
    else if (screen === "learn") renderLearn();
    else if (screen === "mistakes") startMistakes();
    else renderHome();
  }

  /* ----- home ----- */
  function renderHome() {
    var mcount = Object.keys(mistakes).length;
    render(
      '<div class="topbar" style="justify-content:flex-end">' +
        '<button class="langbtn" data-act="lang">' + langLabel() + "</button></div>" +
      '<div class="hero">' +
        '<div class="flag">🚗</div>' +
        "<h1>" + (lang === "zh" ? "西澳驾照理论考试" : "WA Driver Theory Test") + "</h1>" +
        '<div class="sub">' + (lang === "en"
            ? "Practice the official WA road-rules questions"
            : (lang === "zh" ? "练习西澳官方交通规则题目" : "西澳驾照理论考试练习 · Official WA road-rules questions")) +
        "</div></div>" +
      '<div class="menu">' +
        menuCard("quizlist", "📘", "Practice Quizzes", "练习测验",
          DATA.quizzes.length + (lang === "zh" ? " 套官方测验，每套 30 题" : " official quizzes · 30 questions each")) +
        menuCard("mock", "📝", "Mock Test", "模拟考试",
          lang === "zh" ? "随机 30 题，答对 24 题及格（与真实考试相同）"
                        : "30 random questions · pass with 24 (same as the real test)") +
        menuCard("learn", "💡", "Learn Mode", "学习模式",
          lang === "zh" ? "快速学习：每题直接显示正确答案"
                        : "Fast study: every question with the correct answer shown") +
        menuCard("mistakes", "🔁", "My Mistakes", "我的错题",
          mcount === 0 ? (lang === "zh" ? "暂无错题" : "No mistakes saved yet")
                       : mcount + (lang === "zh" ? " 道错题待复习" : " questions to review")) +
      "</div>" +
      '<div class="homefoot">' +
        (lang === "zh"
          ? "题目来自西澳交通局官方练习测验。真实机考共 30 题，答对 24 题及格。"
          : "Questions from the official Department of Transport WA practice quizzes.<br>" +
            "Real test: 30 questions, 24 correct to pass.") +
        '<br><a href="https://www.transport.wa.gov.au/licensing/drivers-licence/get-a-licence/learner-driver-resources/road-rules-theory-test-quiz" target="_blank" rel="noopener">transport.wa.gov.au</a>' +
      "</div>"
    );
  }
  function menuCard(act, ic, en, zh, note) {
    var title = lang === "zh" ? zh : en;
    var sub = lang === "both" ? zh : "";
    return '<button class="menucard" data-act="menu" data-to="' + act + '">' +
      '<span class="ic">' + ic + "</span>" +
      '<span class="tx"><span class="en">' + esc(title) + "</span>" +
      (sub ? '<span class="cn zh">' + esc(sub) + "</span>" : "") +
      '<span class="note">' + note + "</span></span>" +
      '<span class="arrow">›</span></button>';
  }

  /* ----- quiz list ----- */
  function renderQuizList() {
    var cards = DATA.quizzes.map(function (z) {
      var best = bestScores[z.quiz];
      var n = z.questions.length;
      var bestHtml;
      if (best == null) {
        bestHtml = '<div class="best none">' + (lang === "zh" ? "尚未作答" : "Not tried yet") + "</div>";
      } else {
        var cls = best >= PASS_MARK ? "pass" : "fail";
        bestHtml = '<div class="best ' + cls + '">' +
          (lang === "zh" ? "最好成绩 " : "Best: ") + best + " / " + n +
          (best >= PASS_MARK ? " ✓" : "") + "</div>";
      }
      return '<button class="quizcard" data-act="quiz" data-quiz="' + z.quiz + '">' +
        '<div class="qn">' + (lang === "zh" ? "测验 " : "Quiz ") + z.quiz + "</div>" +
        '<div class="meta">' + n + (lang === "zh" ? " 题" : " questions") + "</div>" +
        bestHtml + "</button>";
    }).join("");
    render(
      topbar(label("Practice Quizzes", "练习测验"), "home") +
      '<div class="quizgrid">' + cards + "</div>"
    );
  }

  /* ----- quiz session ----- */
  var session = null;

  function startQuiz(quizNo) {
    var z = DATA.quizzes.filter(function (x) { return x.quiz === quizNo; })[0];
    session = {
      kind: "quiz", quizNo: quizNo,
      questions: z.questions.slice(),
      i: 0, correct: 0, wrong: [],
      answered: false
    };
    renderQuestion();
  }
  function startMock() {
    session = {
      kind: "mock",
      questions: shuffle(uniqueQuestions).slice(0, TEST_SIZE),
      i: 0, correct: 0, wrong: [],
      answered: false
    };
    renderQuestion();
  }
  function startMistakes() {
    var qs = Object.keys(mistakes).map(byUid).filter(Boolean);
    if (qs.length === 0) {
      render(
        topbar(label("My Mistakes", "我的错题"), "home") +
        '<div class="emptymsg">🎉<br>' +
        (lang === "zh" ? "没有错题！做一些测验来发现要复习的题目。"
          : "No mistakes saved! Take some quizzes to find questions to review.") +
        (lang === "both" ? '<br><span class="zh">没有错题！做一些测验来发现要复习的题目。</span>' : "") +
        "</div>"
      );
      return;
    }
    session = {
      kind: "mistakes",
      questions: shuffle(qs),
      i: 0, correct: 0, wrong: [],
      answered: false
    };
    renderQuestion();
  }

  function sessionTitle() {
    if (session.kind === "quiz") return label("Quiz " + session.quizNo, "测验 " + session.quizNo);
    if (session.kind === "mock") return label("Mock Test", "模拟考试");
    return label("My Mistakes", "我的错题");
  }
  function sessionBack() {
    return session.kind === "quiz" ? "quizlist" : "home";
  }

  function renderQuestion() {
    var q = session.questions[session.i];
    var n = session.questions.length;
    var multi = !!q.multi;
    var optsHtml = q.opts.map(function (o, i) {
      return '<button class="opt" data-act="answer" data-i="' + i + '">' +
        '<span class="letter">' + LETTERS[i] + "</span>" +
        '<span class="otx">' + bi(o.en, o.zh) + "</span></button>";
    }).join("");
    var hint = "";
    if (multi) {
      hint = '<div class="feedback" style="background:var(--gold-soft);color:var(--gold)">' +
        label("Select ALL correct answers, then press Check.", "请选出所有正确答案，然后按“检查”。") + "</div>";
    }
    render(
      topbar(sessionTitle(), sessionBack()) +
      '<div class="progressrow">' +
        '<div class="progressbar"><div style="width:' + (100 * session.i / n) + '%"></div></div>' +
        '<div class="progresstext">' + (session.i + 1) + " / " + n + "</div></div>" +
      '<div class="qcard">' +
        '<div class="qtext">' + bi(q.en, q.zh) + "</div>" +
        (q.img ? '<div class="qimg"><img src="images/' + esc(q.img) + '" alt="' + esc(q.imgAlt || "question image") + '"></div>' : "") +
        '<button class="speakbtn" data-act="speak">🔊 ' + (lang === "zh" ? "朗读" : "Read aloud") + "</button>" +
        hint +
        '<div class="opts">' + optsHtml + "</div>" +
        '<div id="fb"></div>' +
        '<div class="nextrow" id="nextrow">' +
          (multi ? '<button class="bigbtn" data-act="check" id="checkbtn">' + label("Check", "检查") + "</button>" : "") +
        "</div>" +
      "</div>"
    );
    session.answered = false;
    session.multiSel = {};
  }

  function correctIndices(q) {
    if (Array.isArray(q.correct)) return q.correct;
    return [q.correct];
  }

  function onAnswer(i) {
    var q = session.questions[session.i];
    if (q.multi) {
      if (session.answered) return;
      // toggle selection
      session.multiSel[i] = !session.multiSel[i];
      var btns = app.querySelectorAll(".opt");
      btns[i].classList.toggle("sel-correct", false);
      btns[i].style.borderColor = session.multiSel[i] ? "var(--accent)" : "var(--line)";
      btns[i].style.background = session.multiSel[i] ? "var(--accent-soft)" : "var(--surface2)";
      return;
    }
    if (session.answered) return;
    session.answered = true;
    var ok = correctIndices(q).indexOf(i) >= 0;
    finishAnswer(q, ok, [i]);
  }

  function onCheck() {
    var q = session.questions[session.i];
    if (session.answered) return;
    var sel = Object.keys(session.multiSel).filter(function (k) { return session.multiSel[k]; })
      .map(function (k) { return parseInt(k, 10); });
    if (sel.length === 0) return;
    session.answered = true;
    var corr = correctIndices(q);
    var ok = sel.length === corr.length && sel.every(function (x) { return corr.indexOf(x) >= 0; });
    finishAnswer(q, ok, sel);
    var cb = document.getElementById("checkbtn");
    if (cb) cb.hidden = true;
  }

  function finishAnswer(q, ok, selected) {
    var corr = correctIndices(q);
    var btns = app.querySelectorAll(".opt");
    for (var b = 0; b < btns.length; b++) {
      btns[b].disabled = true;
      btns[b].style.borderColor = ""; btns[b].style.background = "";
      if (corr.indexOf(b) >= 0) btns[b].classList.add(ok && selected.indexOf(b) >= 0 ? "sel-correct" : "reveal-correct");
      if (!ok && selected.indexOf(b) >= 0 && corr.indexOf(b) < 0) btns[b].classList.add("sel-wrong");
    }
    if (ok) {
      session.correct++;
      if (session.kind === "mistakes") {
        delete mistakes[q.uid];
        store.set("mistakes", mistakes);
      }
    } else {
      session.wrong.push({ q: q, selected: selected });
      mistakes[q.uid] = true;
      store.set("mistakes", mistakes);
    }
    var fb = document.getElementById("fb");
    fb.innerHTML = ok
      ? '<div class="feedback good">' + bi("✓ Correct!", "回答正确！") + "</div>"
      : '<div class="feedback bad">' + bi("✗ Not quite. The correct answer is " +
          corr.map(function (c) { return LETTERS[c]; }).join(" + ") + ".",
          "答错了。正确答案是 " + corr.map(function (c) { return LETTERS[c]; }).join(" + ") + "。") + "</div>";
    var last = session.i + 1 >= session.questions.length;
    document.getElementById("nextrow").innerHTML =
      '<button class="bigbtn" data-act="next">' +
      (last ? label("See results", "查看成绩") : label("Next question", "下一题")) +
      "</button>";
  }

  function onNext() {
    session.i++;
    if (session.i >= session.questions.length) renderResults();
    else renderQuestion();
  }

  function renderResults() {
    var n = session.questions.length;
    var score = session.correct;
    var isTest = session.kind === "quiz" || session.kind === "mock";
    var passed = score >= Math.ceil(PASS_MARK / TEST_SIZE * n);
    if (session.kind === "quiz") {
      var prev = bestScores[session.quizNo];
      if (prev == null || score > prev) {
        bestScores[session.quizNo] = score;
        store.set("best", bestScores);
      }
    }
    var emoji = score === n ? "🏆" : passed ? "🎉" : "💪";
    var passHtml = "";
    if (isTest) {
      passHtml = passed
        ? '<div class="passnote pass">' + bi("PASS — great work!", "及格 — 太棒了！") + "</div>"
        : '<div class="passnote fail">' + bi("Not passed yet — keep practising!", "还未及格 — 继续加油！") + "</div>";
    }
    var reviewHtml = "";
    if (session.wrong.length) {
      reviewHtml = '<h3 class="mt1">' + label("Review your mistakes", "复习错题") + "</h3>" +
        '<div class="reviewlist">' +
        session.wrong.map(function (w) {
          var corr = correctIndices(w.q);
          return '<div class="reviewitem">' +
            '<div class="rq">' + bi(w.q.en, w.q.zh) + "</div>" +
            (w.q.img ? '<img src="images/' + esc(w.q.img) + '" alt="">' : "") +
            '<div class="ra wrong"><span class="lbl">' + (lang === "zh" ? "你的答案：" : "Your answer: ") + "</span>" +
              w.selected.map(function (s) { return LETTERS[s] + ". " + optText(w.q.opts[s]); }).join("; ") + "</div>" +
            '<div class="ra right"><span class="lbl">' + (lang === "zh" ? "正确答案：" : "Correct: ") + "</span>" +
              corr.map(function (c) { return LETTERS[c] + ". " + optText(w.q.opts[c]); }).join("; ") + "</div>" +
            "</div>";
        }).join("") + "</div>";
    }
    var retryAct = session.kind === "quiz" ? 'data-act="quiz" data-quiz="' + session.quizNo + '"'
      : session.kind === "mock" ? 'data-act="menu" data-to="mock"'
      : 'data-act="menu" data-to="mistakes"';
    render(
      topbar(sessionTitle(), sessionBack()) +
      '<div class="result">' +
        '<div class="big">' + emoji + "</div>" +
        "<h2>" + label("Finished!", "完成！") + "</h2>" +
        '<div class="score">' + score + " / " + n + "</div>" +
        passHtml +
        (lang !== "en" && isTest ? '<div class="cnline zh">真实考试需答对 24/30 题</div>' : "") +
      "</div>" +
      '<div class="nextrow mt1">' +
        '<button class="bigbtn" ' + retryAct + ">" + label("Try again", "再试一次") + "</button>" +
        '<button class="bigbtn secondary" data-act="back" data-to="home">' + label("Home", "主页") + "</button>" +
      "</div>" +
      reviewHtml
    );
  }
  function optText(o) {
    if (lang === "en") return o.en;
    if (lang === "zh") return o.zh || o.en;
    return o.en + (o.zh ? "（" + o.zh + "）" : "");
  }

  /* ----- learn mode ----- */
  var learn = { filter: 0, i: 0, list: null };  // filter 0 = all, 1..11 quiz no

  function learnList() {
    if (learn.filter === 0) return uniqueQuestions;
    var z = DATA.quizzes.filter(function (x) { return x.quiz === learn.filter; })[0];
    return z ? z.questions : [];
  }
  function renderLearn() {
    learn.list = learnList();
    if (learn.i >= learn.list.length) learn.i = 0;
    var q = learn.list[learn.i];
    var chips = ['<button class="chip' + (learn.filter === 0 ? " on" : "") + '" data-act="lfilter" data-f="0">' +
      (lang === "zh" ? "全部" : "All") + " (" + uniqueQuestions.length + ")</button>"];
    DATA.quizzes.forEach(function (z) {
      chips.push('<button class="chip' + (learn.filter === z.quiz ? " on" : "") + '" data-act="lfilter" data-f="' + z.quiz + '">' + z.quiz + "</button>");
    });
    var corr = correctIndices(q);
    var optsHtml = q.opts.map(function (o, i) {
      var isC = corr.indexOf(i) >= 0;
      return '<div class="learnopt' + (isC ? " correct" : "") + '">' +
        '<span class="letter2">' + LETTERS[i] + "</span>" +
        '<span class="otx">' + bi(o.en, o.zh) + "</span>" +
        (isC ? '<span class="tick">✓</span>' : "") + "</div>";
    }).join("");
    render(
      topbar(label("Learn Mode", "学习模式"), "home") +
      '<div class="filterrow">' + chips.join("") + "</div>" +
      '<div class="progressrow">' +
        '<div class="progressbar"><div style="width:' + (100 * (learn.i + 1) / learn.list.length) + '%"></div></div>' +
        '<div class="progresstext">' + (learn.i + 1) + " / " + learn.list.length + "</div></div>" +
      '<div class="learncard">' +
        '<div class="qtext">' + bi(q.en, q.zh) + "</div>" +
        (q.img ? '<div class="qimg"><img src="images/' + esc(q.img) + '" alt="' + esc(q.imgAlt || "") + '"></div>' : "") +
        '<button class="speakbtn" data-act="speaklearn">🔊 ' + (lang === "zh" ? "朗读" : "Read aloud") + "</button>" +
        '<div class="learnopts">' + optsHtml + "</div>" +
      "</div>" +
      '<div class="learnnav">' +
        '<button class="bigbtn secondary" data-act="lprev"' + (learn.i === 0 ? " disabled" : "") + ">&#8592; " + label("Back", "上一题") + "</button>" +
        '<button class="bigbtn" data-act="lnext"' + (learn.i >= learn.list.length - 1 ? " disabled" : "") + ">" + label("Next", "下一题") + " &#8594;</button>" +
      "</div>"
    );
  }

  /* ---------- event delegation ---------- */
  app.addEventListener("click", function (e) {
    var btn = e.target.closest("[data-act]");
    if (!btn) return;
    var act = btn.getAttribute("data-act");
    if (act === "lang") {
      lang = lang === "both" ? "en" : lang === "en" ? "zh" : "both";
      store.set("lang", lang);
      rerender();
    } else if (act === "back") {
      go(btn.getAttribute("data-to"));
    } else if (act === "menu") {
      var to = btn.getAttribute("data-to");
      if (to === "mock") startMock();
      else go(to);
    } else if (act === "quiz") {
      startQuiz(parseInt(btn.getAttribute("data-quiz"), 10));
      current = { screen: "insession" };
    } else if (act === "answer") {
      onAnswer(parseInt(btn.getAttribute("data-i"), 10));
    } else if (act === "check") {
      onCheck();
    } else if (act === "next") {
      onNext();
    } else if (act === "speak") {
      speak(session.questions[session.i]);
    } else if (act === "speaklearn") {
      speak(learn.list[learn.i]);
    } else if (act === "lfilter") {
      learn.filter = parseInt(btn.getAttribute("data-f"), 10);
      learn.i = 0;
      renderLearn();
    } else if (act === "lprev") {
      if (learn.i > 0) { learn.i--; renderLearn(); }
    } else if (act === "lnext") {
      if (learn.i < learn.list.length - 1) { learn.i++; renderLearn(); }
    }
  });

  function rerender() {
    // re-draw current screen after language change (quiz progress is kept)
    if (session && current.screen === "insession") {
      if (session.answered) { renderQuestion(); }  // simplest: redraw question
      else renderQuestion();
    } else {
      go(current.screen, current.arg);
    }
  }

  go("home");
})();
