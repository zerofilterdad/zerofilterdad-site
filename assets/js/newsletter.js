(function () {
  var form = document.getElementById("news-form");
  if (!form) return;
  var note = document.getElementById("news-note");
  var btn = form.querySelector("[type='submit']");
  var emailInput = document.getElementById("news-email");

  function say(text, kind) {
    if (!note) return;
    note.textContent = text;
    note.classList.remove("is-ok", "is-error");
    if (kind) note.classList.add(kind);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (form.classList.contains("is-pending")) return;

    var email = emailInput ? String(emailInput.value || "").trim() : "";
    var honeypot = "";
    var hp = form.querySelector("[name='website']");
    if (hp) honeypot = String(hp.value || "").trim();

    say("", "");
    form.classList.add("is-pending");
    if (btn) btn.disabled = true;

    fetch("/api/subscribe", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({ email: email, website: honeypot }),
    })
      .then(function (res) {
        return res.json().then(function (body) {
          return { status: res.status, body: body || {} };
        }).catch(function () {
          return { status: res.status, body: {} };
        });
      })
      .then(function (result) {
        if (result.status === 200 && result.body.ok === true) {
          form.reset();
          form.classList.add("is-done");
          say("You're on the list. We aren't sending emails yet.", "is-ok");
          return;
        }
        if (result.status === 400 && result.body.error === "invalid_email") {
          say("Please enter a valid email address.", "is-error");
          return;
        }
        if (result.status === 429) {
          say("That's a few in a row. Give it a few minutes and try again.", "is-error");
          return;
        }
        say("Couldn't save that. Please try again in a moment.", "is-error");
      })
      .catch(function () {
        say("Couldn't save that. Please try again in a moment.", "is-error");
      })
      .then(function () {
        form.classList.remove("is-pending");
        if (btn && !form.classList.contains("is-done")) btn.disabled = false;
      });
  });
})();
