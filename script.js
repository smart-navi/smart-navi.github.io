(function () {
  const state = {
    device: "",
    issue: ""
  };

  const deviceDescriptions = {
    iphone: "iPhone",
    other: "Androidスマホ"
  };

  // 【修正ポイント1】
  // 【条件】などのタグや体言止め（命令調）をやめ、人間が質問している自然な文章にする
  const issueConfigs = {
    howto: {
      placeholder: "例：LINEで写真を送りたい、文字を大きくしたい",
      emptyDetail: "やりたいことがまだ決まっていないので、よくある操作を3択で聞いてほしいです。",
      buildNaturalPrompt: function (device, detail) {
        return `${device}の初心者です。「${detail}」のやり方を教えてください。難しいカタカナには簡単な説明をつけて、手順は最初の1つだけ短く教えてください。最後に「1.できた 2.違う 3.言葉の意味」の3択を出してほしいです。`;
      }
    },
    popup: {
      placeholder: "例：赤い文字で警告が出た、元の画面に戻したい",
      emptyDetail: "どんな画面が出たか、よくあるケースを3択で聞いてほしいです。",
      buildNaturalPrompt: function (device, detail) {
        return `${device}の初心者です。「${detail}」という状態で困っています。まず安心させてから、元の安全な画面に戻る一番簡単な方法を教えてください。難しいカタカナには簡単な説明をつけ、手順は最初の1つだけ短く教えて、最後に「1.できた 2.違う 3.言葉の意味」の3択を出してほしいです。`;
      }
    },
    meaning: {
      placeholder: "例：「キャッシュ」「アップデート」の意味を知りたい",
      emptyDetail: "どの言葉の意味を知りたいか聞いてほしいです。",
      buildNaturalPrompt: function (device, detail) {
        return `${device}の初心者です。「${detail}」の意味を、専門用語を使わずに身近な例えで3行以内でわかりやすく教えてください。`;
      }
    },
    broken: {
      placeholder: "例：音が出ない、画面が固まって動かない",
      emptyDetail: "どんな症状か、よくあるケースを3択で聞いてほしいです。",
      buildNaturalPrompt: function (device, detail) {
        return `${device}の初心者です。「${detail}」という不具合で困っています。元の安全な状態に戻る一番簡単な解決法を教えてください。難しいカタカナには簡単な説明をつけ、手順は最初の1つだけ短く教えて、最後に「1.できた 2.違う 3.言葉の意味」の3択を出してほしいです。`;
      }
    }
  };

  const defaultConfig = {
    placeholder: "例：LINEで写真を送りたい／画面に赤い文字が出た",
    emptyDetail: "何に困っているか聞いてほしいです。",
    buildNaturalPrompt: function (device, detail) {
      return `${device}の初心者です。「${detail}」について一番簡単な解決法を教えてください。難しいカタカナには簡単な説明をつけ、手順は最初の1つだけ短く教えて、最後に「1.できた 2.違う 3.言葉の意味」の3択を出してほしいです。`;
    }
  };

  const optionButtons = document.querySelectorAll(".option-btn");
  const detailInput = document.getElementById("detail-input");
  const submitBtn = document.getElementById("submit-btn");
  const inlineNotice = document.getElementById("inline-notice");
  const previewPrompt = document.getElementById("preview-prompt");
  const copyPromptBtn = document.getElementById("copy-prompt-btn");
  const fallbackBox = document.getElementById("fallback-box");
  const fallbackLink = document.getElementById("fallback-link");

  function buildPrompt() {
    const config = issueConfigs[state.issue] || defaultConfig;
    const deviceText = state.device ? deviceDescriptions[state.device] : "スマホ";
    const rawDetail = detailInput.value.trim();
    const detailText = rawDetail ? rawDetail : config.emptyDetail;

    return config.buildNaturalPrompt(deviceText, detailText);
  }

  function buildAiModeUrl() {
    const prompt = buildPrompt();
    // 予備リンク用にも標準パラメータを付与
    const params = new URLSearchParams({
      q: prompt,
      udm: "50",
      source: "hp",
      hl: "ja",
      gl: "jp"
    });
    return "https://www.google.com/search?" + params.toString();
  }

  // 【修正ポイント2】
  // location.href ではなく、HTMLフォームのGET送信でブラウザ標準の遷移を行う
  function submitToAiMode() {
    const prompt = buildPrompt();
    const form = document.createElement("form");
    form.method = "GET";
    form.action = "https://www.google.com/search";

    const params = {
      q: prompt,
      udm: "50",
      source: "hp",
      hl: "ja",
      gl: "jp"
    };

    for (const [key, value] of Object.entries(params)) {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = key;
      input.value = value;
      form.appendChild(input);
    }

    document.body.appendChild(form);
    form.submit();
    document.body.removeChild(form);
  }

  function updatePreview() {
    previewPrompt.textContent = buildPrompt();
    fallbackLink.href = buildAiModeUrl();
  }

  function clearNotice() {
    inlineNotice.classList.remove("visible");
    inlineNotice.textContent = "";
  }

  function showNotice(message, targetElement) {
    inlineNotice.textContent = message;
    inlineNotice.classList.add("visible");
    if (targetElement) {
      targetElement.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  optionButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      const group = btn.getAttribute("data-group");
      const value = btn.getAttribute("data-value");

      document.querySelectorAll('.option-btn[data-group="' + group + '"]').forEach(function (item) {
        item.setAttribute("aria-pressed", "false");
      });

      btn.setAttribute("aria-pressed", "true");
      state[group] = value;

      if (group === "issue" && issueConfigs[value]) {
        detailInput.placeholder = issueConfigs[value].placeholder;
      }

      clearNotice();
      updatePreview();
    });
  });

  detailInput.addEventListener("input", function () {
    updatePreview();
  });

  submitBtn.addEventListener("click", function () {
    if (!state.device) {
      showNotice(
        "上の「1. どんなスマホですか？」から、どれか1つを押してください。",
        document.getElementById("step1-section")
      );
      return;
    }

    if (!state.issue) {
      showNotice(
        "上の「2. どう困っていますか？」から、どれか1つを押してください。",
        document.getElementById("step2-section")
      );
      return;
    }

    clearNotice();
    fallbackLink.href = buildAiModeUrl();
    fallbackBox.classList.add("visible");

    // フォーム送信で遷移を実行
    submitToAiMode();
  });

  copyPromptBtn.addEventListener("click", function () {
    const text = buildPrompt();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        copyPromptBtn.textContent = "コピーしました";
        setTimeout(function () {
          copyPromptBtn.textContent = "質問文をコピー";
        }, 2000);
      });
    }
  });

  updatePreview();
})();
