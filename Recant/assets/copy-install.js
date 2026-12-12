(function () {
  var buttons = document.querySelectorAll("[data-copy-target]");
  buttons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var id = btn.getAttribute("data-copy-target");
      var el = id ? document.getElementById(id) : null;
      if (!el || !navigator.clipboard) return;
      var text = (el.textContent || "").trim();
      navigator.clipboard.writeText(text).then(function () {
        var orig = btn.textContent;
        btn.textContent = "Copied";
        window.setTimeout(function () {
          btn.textContent = orig;
        }, 1600);
      }).catch(function () {});
    });
  });
})();
